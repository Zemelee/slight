export const theme = {
  bg: '#F7F5F0',
  card: '#FFFFFF',
  primary: '#6B8E7F',
  primarySoft: '#E4EFE9',
  accentTrailed: '#E9E4DA',
  text: '#2B2B2B',
  textDim: '#8A857C',
  textFaint: '#B8B2A7',
  ok: '#6B8E7F',
  warn: '#C9A06A',
  danger: '#B97A7A',
  border: '#E8E3D9',
  white: '#FFFFFF',
} as const

export const radius = {
  sm: 12,
  md: 20,
  lg: 24,
  full: 999,
} as const

export const spacing = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
} as const

export type DayLabel = '日' | '一' | '二' | '三' | '四' | '五' | '六'

export const DAY_LABELS: DayLabel[] = ['日', '一', '二', '三', '四', '五', '六']

/** 每次最多排进系统的通知条数（iOS 上限 64，留足余量） */
export const MAX_SCHEDULED = 40

/** 「今天不用」连续次数达到该值时给出降频建议 */
export const ADAPT_STREAK_THRESHOLD = 3

/** snooze 最多次数，超过则静默到下一周期 */
export const MAX_SNOOZE = 2
