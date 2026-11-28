import dayjs from 'dayjs'
import type { AppState, LogEntry, Reminder, Settings } from '@/lib/types'
import { DEFAULT_SETTINGS, defaultReminders } from '@/lib/defaults'

const STORAGE_KEY = '@slight/state/v1'
const ONBOARD_KEY = '@slight/onboarded'

export const initialState: AppState = {
  reminders: [],
  settings: DEFAULT_SETTINGS,
  logs: [],
  dismissedToday: {},
  dismissStreaks: {},
  snoozedUntil: {},
  snoozeCounts: {},
  onboarded: false,
}

function dateKey(when: number): string {
  return dayjs(when).format('YYYY-MM-DD')
}

export interface AppleResult {
  reminderId: string
  icon: string
  name: string
  copy: string
}

export interface ActionPayloads {
  hydrate: { reminders: Reminder[]; settings: Settings; logs: LogEntry[] }
  setOnboarded: boolean
  setSettings: Partial<Settings>
  addReminder: Reminder
  updateReminder: Reminder
  removeReminder: { id: string }
  toggleEnabled: { id: string; enabled: boolean }
  logOk: AppleResult & { at?: number }
  logSnooze: AppleResult & { at?: number; until?: number }
  logDismiss: AppleResult & { at?: number }
  clearTodayLogs: undefined
  restoreDefaults: undefined
  applyFrequencyChange: { id: string; hours: number }
}

export type Action =
  | { type: 'hydrate'; payload: ActionPayloads['hydrate'] }
  | { type: 'setOnboarded'; payload: boolean }
  | { type: 'setSettings'; payload: Partial<Settings> }
  | { type: 'addReminder'; payload: Reminder }
  | { type: 'updateReminder'; payload: Reminder }
  | { type: 'removeReminder'; payload: { id: string } }
  | { type: 'toggleEnabled'; payload: { id: string; enabled: boolean } }
  | { type: 'logOk'; payload: ActionPayloads['logOk'] }
  | { type: 'logSnooze'; payload: ActionPayloads['logSnooze'] }
  | { type: 'logDismiss'; payload: ActionPayloads['logDismiss'] }
  | { type: 'clearTodayLogs'; payload: undefined }
  | { type: 'restoreDefaults'; payload: undefined }
  | { type: 'applyFrequencyChange'; payload: { id: string; hours: number } }

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'hydrate':
      // onboarded 由 ONBOARD_KEY 单独决定，hydrate 不覆盖
      return {
        ...state,
        reminders: action.payload.reminders,
        settings: action.payload.settings,
        logs: action.payload.logs,
      }

    case 'setOnboarded':
      return { ...state, onboarded: action.payload }

    case 'setSettings':
      return { ...state, settings: { ...state.settings, ...action.payload } }

    case 'addReminder':
      return { ...state, reminders: [...state.reminders, action.payload] }

    case 'updateReminder':
      return {
        ...state,
        reminders: state.reminders.map((r) => (r.id === action.payload.id ? action.payload : r)),
      }

    case 'removeReminder': {
      const next = state.reminders.filter((r) => r.id !== action.payload.id)
      // 不可删到空：拒绝删除最后一项
      if (next.length === 0) return state
      return { ...state, reminders: next }
    }

    case 'toggleEnabled':
      return {
        ...state,
        reminders: state.reminders.map((r) =>
          r.id === action.payload.id ? { ...r, enabled: action.payload.enabled } : r,
        ),
      }

    case 'logOk':
      return appendLog(state, action.payload, 'ok')

    case 'logSnooze': {
      const at = action.payload.at ?? Date.now()
      const key = dateKey(at)
      const prev = state.snoozeCounts[action.payload.reminderId]
      const count = prev && prev.date === key ? prev.count + 1 : 1
      const until = action.payload.until ?? at + 10 * 60_000
      const snoozedUntil = { ...state.snoozedUntil }
      if (count > 2) delete snoozedUntil[action.payload.reminderId]
      else snoozedUntil[action.payload.reminderId] = until
      return {
        ...appendLog(state, action.payload, 'snooze'),
        snoozeCounts: {
          ...state.snoozeCounts,
          [action.payload.reminderId]: { date: key, count },
        },
        snoozedUntil,
      }
    }

    case 'logDismiss': {
      const at = action.payload.at ?? Date.now()
      const todayKey = dateKey(at)
      const prev = state.dismissStreaks[action.payload.reminderId]
      const yesterday = dayjs(at).subtract(1, 'day').format('YYYY-MM-DD')
      const count = prev && (prev.date === todayKey || prev.date === yesterday) ? prev.count + 1 : 1
      // 「今天不用」之后不该再有 snooze 补响
      const snoozedUntil = { ...state.snoozedUntil }
      delete snoozedUntil[action.payload.reminderId]
      return {
        ...appendLog(state, action.payload, 'dismiss'),
        dismissedToday: { ...state.dismissedToday, [action.payload.reminderId]: todayKey },
        dismissStreaks: {
          ...state.dismissStreaks,
          [action.payload.reminderId]: { date: todayKey, count },
        },
        snoozedUntil,
      }
    }

    case 'clearTodayLogs': {
      const todayKey = dateKey(Date.now())
      return {
        ...state,
        logs: state.logs.filter((l) => dateKey(l.at) !== todayKey),
        dismissedToday: Object.fromEntries(
          Object.entries(state.dismissedToday).filter(([, v]) => v !== todayKey),
        ),
        dismissStreaks: Object.fromEntries(
          Object.entries(state.dismissStreaks).filter(([, v]) => v.date !== todayKey),
        ),
      }
    }

    case 'restoreDefaults':
      return {
        ...state,
        reminders: defaultReminders(),
        settings: DEFAULT_SETTINGS,
        dismissedToday: {},
        dismissStreaks: {},
        snoozedUntil: {},
        snoozeCounts: {},
      }

    case 'applyFrequencyChange':
      return {
        ...state,
        reminders: state.reminders.map((r) =>
          r.id === action.payload.id
            ? { ...r, trigger: { type: 'interval', minutes: action.payload.hours } }
            : r,
        ),
        dismissStreaks: {
          ...state.dismissStreaks,
          [action.payload.id]: { date: dateKey(Date.now()), count: 0 },
        },
      }

    default:
      return state
  }
}

function appendLog(
  state: AppState,
  payload: { reminderId: string; icon: string; name: string; copy: string; at?: number },
  result: LogEntry['result'],
): AppState {
  const entry: LogEntry = {
    id: `${payload.reminderId}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    reminderId: payload.reminderId,
    icon: payload.icon,
    name: payload.name,
    copy: payload.copy,
    at: payload.at ?? Date.now(),
    result,
  }
  return { ...state, logs: [...state.logs, entry] }
}

export { STORAGE_KEY, ONBOARD_KEY }
