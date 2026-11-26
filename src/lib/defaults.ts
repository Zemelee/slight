import type { Reminder, Settings } from './types'

export const EMOJI_PRESETS = [
  '💧', '🌿', '☕', '🧍', '👁️', '🐾', '🪴', '🍎',
  '🥛', '📖', '🛏️', '☀️', '🌙', '✋', '🚶', '🍵',
]

export const DEFAULT_SETTINGS: Settings = {
  dailyLimit: 8,
  minGap: 20,
  quietEnabled: true,
  quietStart: '22:00',
  quietEnd: '08:00',
}

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6]
const WORKDAYS = [1, 2, 3, 4, 5]

export function defaultReminders(): Reminder[] {
  return [
    {
      id: 'r-water',
      icon: '💧',
      name: '喝口水',
      copies: ['抿一口就好～', '杯子还在手边吗？', '别等渴了才想起我'],
      trigger: { type: 'interval', minutes: 45 },
      activeWindow: { days: [...ALL_DAYS], start: '09:00', end: '21:00' },
      priority: 2,
      enabled: true,
    },
    {
      id: 'r-stand',
      icon: '🧍',
      name: '站起来',
      copies: ['走两步？就三步也行', '椅子坐热了，换换腿', '去接杯水顺便伸个懒腰'],
      trigger: { type: 'interval', minutes: 60 },
      activeWindow: { days: [...WORKDAYS], start: '09:30', end: '19:00' },
      priority: 3,
      enabled: true,
    },
    {
      id: 'r-eyes',
      icon: '👁️',
      name: '远眺20秒',
      copies: ['看窗外最远的那棵树，20 秒', '屏幕先放下，眼睛眨两下'],
      trigger: { type: 'times', count: 4 },
      activeWindow: { days: [...WORKDAYS], start: '09:00', end: '19:00' },
      priority: 2,
      enabled: true,
    },
  ]
}
