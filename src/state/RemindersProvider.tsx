import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { AppState as RNAppState, Platform } from 'react-native'
import dayjs from 'dayjs'
import * as Notifications from 'expo-notifications'
import type { AppState, LogEntry, Reminder, Settings } from '@/lib/types'
import { DEFAULT_SETTINGS, defaultReminders } from '@/lib/defaults'
import { initialState, reducer, STORAGE_KEY, ONBOARD_KEY } from '@/lib/store'
import {
  configureNotifications,
  rescheduleAll,
  firePreviewNow,
  permissionStatus,
} from '@/lib/notifications'
import { MAX_SNOOZE } from '@/lib/theme'

export interface SlightContextValue {
  ready: boolean
  state: AppState
  addReminder: (r: Reminder) => void
  updateReminder: (r: Reminder) => void
  removeReminder: (id: string) => void
  toggleEnabled: (id: string, enabled: boolean) => void
  setSettings: (s: Partial<Settings>) => void
  logOk: (info: { reminderId: string; icon: string; name: string; copy: string }) => void
  logSnooze: (info: { reminderId: string; icon: string; name: string; copy: string }) => void
  logDismiss: (info: { reminderId: string; icon: string; name: string; copy: string }) => void
  completeOnboarding: (requestPermission?: boolean) => void
  /** 调试用：直接切换 onboarded（不写盘，由持久化 effect 统一落盘） */
  setOnboarded: (value: boolean) => void
  /** 调试用：用外部快照整体替换 reminders/settings/logs */
  replaceAll: (payload: {
    reminders: Reminder[]
    settings: Settings
    logs: LogEntry[]
  }) => void
  clearTodayLogs: () => void
  restoreDefaults: () => void
  applyFrequencyChange: (id: string, hoursMinutes: number) => void
  simulateNow: () => Promise<string>
  permission: {
    granted: boolean
    status: string
    canAskAgain?: boolean
    checking: boolean
  }
  askPermission: () => Promise<boolean>
}

const SlightContext = createContext<SlightContextValue | null>(null)

type NResponse = Notifications.NotificationResponse

export function SlightProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [state, dispatch] = useReducer(reducer, initialState)
  const [ready, setReady] = useState(false)
  const [permission, setPermission] = useState<SlightContextValue['permission']>({
    granted: false,
    status: 'unknown',
    checking: true,
  })
  const hydratedRef = useRef(false)
  const stateRef = useRef<AppState>(initialState)

  // 保证异步回调里读到的永远是最新的 state
  useEffect(() => {
    stateRef.current = state
  }, [state])

  /** 处理一条通知响应（点击或动作按钮） */
  const handleResponse = useCallback(async (response: NResponse) => {
    const s = stateRef.current
    const data = (response.notification.request.content.data ?? {}) as {
      reminderId?: string
      icon?: string
      name?: string
      copy?: string
    }
    if (!data?.reminderId) return
    const info = {
      reminderId: data.reminderId,
      icon: data.icon ?? '',
      name: data.name ?? '',
      copy: data.copy ?? '',
    }
    const actionId = response.actionIdentifier
    // 与 store 的 dateKey 一致：本地时区（toISOString 是 UTC，凌晨会错一天）
    const todayKey = dayjs().format('YYYY-MM-DD')

    if (actionId === 'SLIGHT_OK' || actionId === Notifications.DEFAULT_ACTION_IDENTIFIER) {
      dispatch({ type: 'logOk', payload: info })
      return
    }

    if (actionId === 'SLIGHT_DISMISS') {
      dispatch({ type: 'logDismiss', payload: info })
      return
    }

    if (actionId === 'SLIGHT_SNOOZE') {
      const prevCount = s.snoozeCounts[data.reminderId]
      const countToday = prevCount && prevCount.date === todayKey ? prevCount.count : 0
      if (countToday >= MAX_SNOOZE) {
        // 今日已 snooze 满 -> 视为「今天不用」
        dispatch({ type: 'logDismiss', payload: info })
        return
      }
      const until = Date.now() + 10 * 60_000
      const reminder = s.reminders.find((r) => r.id === data.reminderId)
      const pool = (reminder?.copies ?? []).filter((c) => c !== data.copy)
      const source = pool.length > 0 ? pool : (reminder?.copies ?? [])
      const text = source[Math.floor(Math.random() * source.length)] ?? ''
      // 只落账 snoozedUntil；排程由 state 变化触发的 rescheduleAll 统一完成，
      // 避免「直排 + cancelAll 重排」互相覆盖导致 snooze 被取消
      dispatch({ type: 'logSnooze', payload: { ...info, copy: text, until } })
    }
  }, [])

  // 运行时监听（应用在前台/后台被唤醒时）
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      void handleResponse(response)
    })
    return () => sub.remove()
  }, [handleResponse])

  // 回前台时重排：已弹掉的通知腾出名额，把排程窗口向后滚动
  useEffect(() => {
    if (Platform.OS === 'web') return
    const sub = RNAppState.addEventListener('change', (status) => {
      if (status === 'active' && hydratedRef.current) {
        void rescheduleAll(stateRef.current, 'foreground')
      }
    })
    return () => sub.remove()
  }, [])

  // ---------- 启动：读档 + 配置通知 ----------
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        await configureNotifications()
        const raw = await AsyncStorage.getItem(STORAGE_KEY)
        // onboarded 以 ONBOARD_KEY 为唯一来源；缺失即视为未完成引导
        const onboarded = (await AsyncStorage.getItem(ONBOARD_KEY)) === '1'
        let reminders: Reminder[]
        let settings: Settings
        let logs: LogEntry[] = []
        if (raw) {
          const parsed = JSON.parse(raw) as {
            reminders?: Reminder[]
            settings?: Settings
            logs?: LogEntry[]
          }
          reminders = (parsed.reminders ?? defaultReminders()).filter(Boolean)
          settings = parsed.settings ?? DEFAULT_SETTINGS
          logs = Array.isArray(parsed.logs) ? parsed.logs : []
        } else {
          reminders = defaultReminders()
          settings = DEFAULT_SETTINGS
          logs = []
          await AsyncStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ reminders, settings, logs }),
          )
        }
        if (cancelled) return
        const loaded: AppState = { ...initialState, reminders, settings, logs, onboarded }
        dispatch({ type: 'hydrate', payload: { reminders, settings, logs } })
        dispatch({ type: 'setOnboarded', payload: onboarded })
        stateRef.current = loaded

        const perm = await permissionStatus()
        if (cancelled) return
        setPermission({ ...perm, checking: false })
      } catch (error) {
        console.warn('[slight] init failed', error)
      } finally {
        if (!cancelled) {
          setReady(true)
          hydratedRef.current = true
          const snapshot = stateRef.current
          try {
            await rescheduleAll(snapshot, 'cold-start')
          } catch (error) {
            console.warn('[slight] initial reschedule failed', error)
          }
        }
      }

      // 冷启动：把用户上次对通知的响应落账。
      // 放在初始排程之后，这样这里的 dispatch 触发的 state effect 会再重排一次，
      // 把「等10分钟」等动作一并排进系统；web 无原生模块，跳过。
      if (cancelled || Platform.OS === 'web') return
      try {
        const response = await Notifications.getLastNotificationResponseAsync()
        if (response) {
          await Notifications.clearLastNotificationResponseAsync().catch(
            () => undefined,
          )
          await handleResponse(response)
        }
      } catch (error) {
        console.warn('[slight] cold-start response failed', error)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [handleResponse])

  const syncSnapshot = useCallback(async () => {
    try {
      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          reminders: state.reminders,
          settings: state.settings,
          logs: state.logs,
        }),
      )
    } catch (error) {
      console.warn('[slight] persist failed', error)
    }
  }, [state])

  // 数据变化 -> 写盘（含 onboarded 标记）+ 重排通知
  useEffect(() => {
    if (!hydratedRef.current) return
    void syncSnapshot()
    AsyncStorage.setItem(ONBOARD_KEY, state.onboarded ? '1' : '0').catch(
      () => undefined,
    )
    void rescheduleAll(state, 'state-changed')
  }, [state, syncSnapshot])

  const api: SlightContextValue = {
    ready,
    state,
    addReminder: (r) => dispatch({ type: 'addReminder', payload: r }),
    updateReminder: (r) => dispatch({ type: 'updateReminder', payload: r }),
    removeReminder: (id) => dispatch({ type: 'removeReminder', payload: { id } }),
    toggleEnabled: (id, enabled) =>
      dispatch({ type: 'toggleEnabled', payload: { id, enabled } }),
    setSettings: (s) => dispatch({ type: 'setSettings', payload: s }),
    logOk: (info) => dispatch({ type: 'logOk', payload: info }),
    logSnooze: (info) => dispatch({ type: 'logSnooze', payload: info }),
    logDismiss: (info) => dispatch({ type: 'logDismiss', payload: info }),
    completeOnboarding: (requestPermission = true) => {
      dispatch({ type: 'setOnboarded', payload: true })
      if (requestPermission) void askPermission()
    },
    setOnboarded: (value) => {
      dispatch({ type: 'setOnboarded', payload: value })
      stateRef.current = { ...stateRef.current, onboarded: value }
    },
    replaceAll: (payload) => {
      const next: AppState = { ...initialState, ...payload, onboarded: stateRef.current.onboarded }
      dispatch({ type: 'hydrate', payload })
      stateRef.current = next
    },
    clearTodayLogs: () => dispatch({ type: 'clearTodayLogs', payload: undefined }),
    restoreDefaults: () => dispatch({ type: 'restoreDefaults', payload: undefined }),
    applyFrequencyChange: (id, hoursMinutes) =>
      dispatch({ type: 'applyFrequencyChange', payload: { id, hours: hoursMinutes } }),
    simulateNow: async () => {
      const result = await firePreviewNow(state)
      return result.text
    },
    permission,
    askPermission: () => askPermission(),
  }

  return <SlightContext.Provider value={api}>{children}</SlightContext.Provider>

  async function askPermission(): Promise<boolean> {
    try {
      const mod = Notifications as unknown as {
        requestPermissionsAsync: (options: unknown) => Promise<{
          granted?: boolean
          status?: string
        }>
      }
      const res = await mod.requestPermissionsAsync({
        ios: { allowAlert: true, allowSound: false, allowBadge: false, allowCarPlay: false },
        android: {},
      })
      const current = await permissionStatus()
      setPermission({ ...current, checking: false })
      return Boolean(res.granted)
    } catch (error) {
      console.warn('[slight] permission failed', error)
      const current = await permissionStatus().catch(() => ({
        granted: false,
        status: 'unknown',
      }))
      setPermission({ ...current, checking: false })
      return Boolean(current.granted)
    }
  }
}

export function useReminders(): SlightContextValue {
  const ctx = useContext(SlightContext)
  if (!ctx) throw new Error('useReminders must be used inside <SlightProvider>')
  return ctx
}
