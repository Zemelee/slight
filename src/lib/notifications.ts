import { Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import {
  AndroidImportance,
  AndroidNotificationVisibility,
} from 'expo-notifications/build/NotificationChannelManager.types'
import type { AppState } from '@/lib/types'
import { planSchedule, type Planned } from '@/lib/engine'

export const CHANNEL_GENTLE = 'nudge-gentle'

/** 动作标识 */
export const ACTION_OK = 'SLIGHT_OK'
export const ACTION_SNOOZE = 'SLIGHT_SNOOZE'
export const ACTION_DISMISS = 'SLIGHT_DISMISS'
export const CATEGORY_SLIGHT = 'slight-nudge'

let configured = false
const nativeSupported = Platform.OS !== 'web'

/** 前置配置：handler（前台静音横幅）、Android 渠道、iOS 类别 + 3 个动作 */
export async function configureNotifications(): Promise<void> {
  if (!nativeSupported) return
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  })

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL_GENTLE, {
      name: '轻提醒',
      importance: AndroidImportance.DEFAULT,
      vibrationPattern: [0, 60, 80, 60],
      enableLights: false,
      showBadge: false,
      lockscreenVisibility: AndroidNotificationVisibility.PRIVATE,
    })
  }

  await Notifications.setNotificationCategoryAsync(CATEGORY_SLIGHT, [
    { identifier: ACTION_OK, buttonTitle: '好的', options: { opensAppToForeground: false } },
    { identifier: ACTION_SNOOZE, buttonTitle: '等10分钟', options: { opensAppToForeground: false } },
    { identifier: ACTION_DISMISS, buttonTitle: '今天不用', options: { opensAppToForeground: false } },
  ])

  configured = true
}

/** 权限现状 */
export async function permissionStatus(): Promise<{
  granted: boolean
  status: string
  canAskAgain?: boolean
}> {
  if (!nativeSupported) return { granted: false, status: 'unavailable', canAskAgain: false }
  const settings = await Notifications.getPermissionsAsync()
  return {
    granted: settings.granted,
    status: settings.status,
    canAskAgain: settings.canAskAgain,
  }
}

async function scheduleOne(plan: Planned): Promise<string | null> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `${plan.reminder.icon} ${plan.reminder.name}`,
        body: plan.copy,
        sound: false,
        categoryIdentifier: CATEGORY_SLIGHT,
        data: {
          reminderId: plan.reminder.id,
          icon: plan.reminder.icon,
          name: plan.reminder.name,
          copy: plan.copy,
        },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(plan.at),
        channelId: CHANNEL_GENTLE,
      },
    })
  } catch (error) {
    console.warn('[slight] schedule failed', error)
    return null
  }
}

/**
 * 全量重排：先取消所有已排，再排入最近 MAX_SCHEDULED 条。
 * @param reason 透传给回调，便于调用方在 UI 上提示
 */
export async function rescheduleAll(
  state: AppState,
  reason = 'config-changed',
): Promise<{ count: number; nextAt: number | null; reason: string }> {
  if (!nativeSupported) {
    const plans = planSchedule(state, Date.now())
    return { count: 0, nextAt: plans[0]?.at ?? null, reason }
  }
  try {
    await Notifications.cancelAllScheduledNotificationsAsync()
  } catch (error) {
    console.warn('[slight] cancel failed', error)
  }
  const plans = planSchedule(state, Date.now(), { ignoreDailyLimit: false })
  let count = 0
  for (const p of plans) {
    const id = await scheduleOne(p)
    if (id) count += 1
  }
  return { count, nextAt: plans[0]?.at ?? null, reason }
}

/** 立刻补排一条 snooze（临时单条），不动其它已排 */
export async function scheduleSnooze(
  info: { reminderId: string; icon: string; name: string },
  at: number,
  copy: string,
): Promise<string | null> {
  try {
    return await Notifications.scheduleNotificationAsync({
      content: {
        title: `${info.icon} ${info.name}`,
        body: copy,
        sound: false,
        categoryIdentifier: CATEGORY_SLIGHT,
        data: { reminderId: info.reminderId, icon: info.icon, name: info.name, copy },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(at),
        channelId: CHANNEL_GENTLE,
      },
    })
  } catch (error) {
    console.warn('[slight] snooze failed', error)
    return null
  }
}

/**
 * 从所有启用提醒中挑一条「现在就能弹」的预览候选：
 * 优先选优先级高（数字小）的；若都在静默段或都被 dismiss 则返回 null。
 */
export function findNextImmediatelyPlannable(state: AppState): Planned | null {
  const { reminders } = state
  const now = Date.now()
  const today = new Date()
  const key = `${today.getFullYear()}-${today.getMonth() + 1}-${today.getDate()}`
  const dismissedIds = Object.keys(state.dismissedToday).filter(
    (id) => state.dismissedToday[id] === key,
  )
  const pool = reminders.filter((r) => r.enabled && !dismissedIds.includes(r.id))
  if (pool.length === 0) return null
  pool.sort((a, b) => a.priority - b.priority)
  const first = pool[0]
  return {
    reminder: first,
    copy: first.copies[Math.floor(Math.random() * first.copies.length)] ?? '',
    at: now + 1500,
  }
}

/** 调试用：立即弹一条当前排在第一位的提醒 */
export async function firePreviewNow(state: AppState): Promise<{ ok: boolean; text: string }> {
  const next = findNextImmediatelyPlannable(state)
  if (!next) {
    return { ok: false, text: '当前没有可用的提醒' }
  }
  const pick = next
  await Notifications.scheduleNotificationAsync({
    content: {
      title: `${pick.reminder.icon} ${pick.reminder.name}`,
      body: pick.copy,
      sound: false,
      categoryIdentifier: CATEGORY_SLIGHT,
      data: {
        reminderId: pick.reminder.id,
        icon: pick.reminder.icon,
        name: pick.reminder.name,
        copy: pick.copy,
      },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 1,
      channelId: CHANNEL_GENTLE,
    },
  })
  return { ok: true, text: `已排入 1 秒后 · ${pick.reminder.icon} ${pick.reminder.name}` }
}

export function isConfigured(): boolean {
  return configured
}
