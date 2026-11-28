export type Priority = 1 | 2 | 3

/** 1 = 高（冲突时优先弹），3 = 低 */
export type Trigger =
  | { type: 'interval'; minutes: number }
  | { type: 'times'; count: number }

export interface ActiveWindow {
  /** 0=周日 .. 6=周六 */
  days: number[]
  /** 'HH:mm' */
  start: string
  /** 'HH:mm' */
  end: string
}

export interface Reminder {
  id: string
  /** emoji */
  icon: string
  name: string
  /** 文案池，每次随机取一条 */
  copies: string[]
  trigger: Trigger
  activeWindow: ActiveWindow
  priority: Priority
  enabled: boolean
}

export type LogResult = 'ok' | 'snooze' | 'dismiss'

export interface LogEntry {
  id: string
  reminderId: string
  icon: string
  name: string
  copy: string
  /** ms timestamp */
  at: number
  result: LogResult
}

export interface Settings {
  dailyLimit: number
  /** 两条提醒最小间隔（分钟） */
  minGap: number
  quietEnabled: boolean
  /** 'HH:mm' */
  quietStart: string
  /** 'HH:mm' */
  quietEnd: string
}

export interface AppState {
  reminders: Reminder[]
  settings: Settings
  logs: LogEntry[]
  /** reminderId -> 'YYYY-MM-DD'（今天已对该项点了「今天不用」） */
  dismissedToday: Record<string, string>
  /** reminderId -> 'YYYY-MM-DD'（连续点「今天不用」的次数按天记录的那天） */
  dismissStreaks: Record<string, { date: string; count: number }>
  /** reminderId -> ms timestamp，snooze 到何时 */
  snoozedUntil: Record<string, number>
  /** reminderId -> 当前已连续点「等10分钟」次数（跨天清零） */
  snoozeCounts: Record<string, { date: string; count: number }>
  /** 连续 dismiss 已被处理的日期，用于自适应建议去重 */
  onboarded: boolean
}

/** 一条待排入系统的候选提醒 */
export interface Candidate {
  at: number
  reminder: Reminder
  copy: string
  /** 用户主动 snooze 的补响：排程时豁免每日上限与最小间隔 */
  snooze?: boolean
}
