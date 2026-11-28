import dayjs from 'dayjs'
import type { AppState, Candidate, Reminder, Settings } from '@/lib/types'
import { MAX_SCHEDULED } from '@/lib/theme'
import { atTime, isQuietNow, parseHMS } from '@/lib/time'
import { hashSeed, mulberry32, randomSlots } from '@/lib/random'

/** 只规划未来 WINDOW_HOURS 小时内的候选 */
const WINDOW_HOURS = 24

function dateKey(value: Date | dayjs.Dayjs): string {
  return dayjs(value).format('YYYY-MM-DD')
}

export function isDismissedToday(state: AppState, reminderId: string, when: dayjs.Dayjs): boolean {
  return state.dismissedToday[reminderId] === dateKey(when)
}

/** 「今天不用」连续几天（同一天多次点只计一次） */
export function dismissStreak(state: AppState, reminderId: string): number {
  const rec = state.dismissStreaks[reminderId]
  if (!rec) return 0
  const today = dateKey(dayjs())
  if (rec.date === today) return rec.count
  const yesterday = dateKey(dayjs().subtract(1, 'day'))
  return rec.date === yesterday ? rec.count : 0
}

function quietWindow(settings: Settings): { start: number; end: number } {
  const s = parseHMS(settings.quietStart)
  const e = parseHMS(settings.quietEnd)
  return { start: s.hour * 60 + s.minute, end: e.hour * 60 + e.minute }
}

function insideQuiet(settings: Settings, at: number): boolean {
  if (!settings.quietEnabled) return false
  const { start, end } = quietWindow(settings)
  return isQuietNow(dayjs(at).hour() * 60 + dayjs(at).minute(), start, end)
}

/** 在 now 时刻是否处于该提醒的生效时段内（含跨零点的结束时间处理） */
function inActiveWindow(r: Reminder, d: dayjs.Dayjs): boolean {
  if (!r.activeWindow.days.includes(d.day())) return false
  const start = parseHMS(r.activeWindow.start)
  const end = parseHMS(r.activeWindow.end)
  const cur = d.hour() * 60 + d.minute()
  const s = start.hour * 60 + start.minute
  const e = end.hour * 60 + end.minute
  if (s <= e) return cur >= s && cur < e
  // 跨零点窗口
  return cur >= s || cur < e
}

/**
 * 单条提醒在 [fromMs, toMs) 内的候选时刻。
 * - interval：从「生效窗口起点 + k*step」开始，逐日推进；若当前正在窗口内则取下一个 tick。
 * - times：以当天窗口为基准随机 N 个时刻（种子=日期+id，保证当天稳定、不再漂移）。
 */
function candidatesFor(r: Reminder, fromMs: number, toMs: number): { at: number }[] {
  const out: { at: number }[] = []
  const stepMs = r.trigger.type === 'interval' ? r.trigger.minutes * 60_000 : 0

  let day = dayjs(fromMs).startOf('day').subtract(1, 'day')
  const lastDay = dayjs(toMs).startOf('day').add(1, 'day')

  while (day.isBefore(lastDay)) {
    if (r.activeWindow.days.includes(day.day())) {
      const winStart = atTime(day, r.activeWindow.start).valueOf()
      const winEnd = atTime(day, r.activeWindow.end).valueOf()

      if (r.trigger.type === 'interval') {
        const k = Math.max(0, Math.ceil((fromMs - winStart) / stepMs))
        for (let i = k; ; i += 1) {
          const t = winStart + i * stepMs
          if (t >= toMs) break
          if (winEnd > winStart && t > winEnd) break
          if (winEnd <= winStart && t > winEnd) break
          if (t > fromMs) out.push({ at: t })
        }
        // 冷启动正在窗口内时，把「下一个 tick」补上（避免要等满一个间隔才响）
        const now = Date.now()
        if (inActiveWindow(r, dayjs(now))) {
          const next = winStart + (Math.floor((now - winStart) / stepMs) + 1) * stepMs
          if (next > now && next > fromMs && next < winEnd && next < toMs) out.push({ at: next })
        }
      } else {
        // times：窗口跨度（分钟），跨零点按 +24h 处理
        const span = winEnd > winStart ? winEnd - winStart : winEnd + 24 * 3600_000 - winStart
        const rand = mulberry32(hashSeed(`${r.id}|${dateKey(day)}`))
        const slots = randomSlots(rand, 0, Math.round(span / 60_000), r.trigger.count)
        for (const s of slots) {
          const t = winStart + s * 60_000
          if (t > fromMs && t < toMs) out.push({ at: t })
        }
      }
    }
    day = day.add(1, 'day')
  }

  return Array.from(new Map(out.map((o) => [o.at, o])).values()).sort((a, b) => a.at - b.at)
}

/** 文案随机；avoid 非空且池子还有别的选项时不重复 */
export function pickCopy(copies: string[], seedBase: string, avoid?: string): string {
  if (copies.length === 0) return ''
  const pool = avoid ? copies.filter((c) => c !== avoid) : copies
  const source = pool.length > 0 ? pool : copies
  const rand = mulberry32(hashSeed(seedBase))
  return source[Math.floor(rand() * source.length)]
}

export interface Planned {
  reminder: Reminder
  copy: string
  at: number
}

/**
 * 汇总 [fromMs, toMs) 内所有提醒的原始候选，并按时间 + 优先级排序。
 * 已 snooze 的提醒只保留 snooze 时刻，且压掉它之前的常规候选——
 * 用户点了「等10分钟」就不该在原节拍上再响一次。
 */
function rawCandidates(
  state: AppState,
  settings: Settings,
  fromMs: number,
  toMs: number,
): Candidate[] {
  const raw: Candidate[] = []
  const from = dayjs(fromMs)

  for (const reminder of state.reminders) {
    if (!reminder.enabled) continue
    if (isDismissedToday(state, reminder.id, from)) continue

    let snoozeAt: number | undefined
    const pending = state.snoozedUntil[reminder.id]
    if (pending !== undefined && pending > fromMs) {
      // snooze 落在静默段内时顺延到静默结束，避免「等10分钟」变成深夜弹窗
      snoozeAt = shiftOutOfQuiet(settings, pending)
      if (snoozeAt < toMs) {
        raw.push({
          at: snoozeAt,
          reminder,
          copy: pickCopy(reminder.copies, `${reminder.id}|${snoozeAt}`),
          snooze: true,
        })
      }
    }

    for (const c of candidatesFor(reminder, fromMs, toMs)) {
      if (snoozeAt !== undefined && c.at < snoozeAt) continue
      if (insideQuiet(settings, c.at)) continue
      raw.push({
        at: c.at,
        reminder,
        copy: pickCopy(reminder.copies, `${reminder.id}|${c.at}`),
      })
    }
  }

  raw.sort((a, b) => (a.at === b.at ? a.reminder.priority - b.reminder.priority : a.at - b.at))
  return raw
}

/**
 * 按时间升序选点：
 * - 每日上限：自然日维度，已达上限后该日后续候选丢弃。
 * - 最小间隔：与上一条已选间隔不足 minGap 分钟者跳过。
 * - snooze：用户主动要求的补响，豁免以上频控，保证一定排入。
 */
function buildPlan(
  state: AppState,
  nowMs: number,
  untilMs: number,
  options: { cap: number; ignoreDailyLimit: boolean },
): Planned[] {
  const { settings } = state
  const raw = rawCandidates(state, settings, nowMs, untilMs)

  const picked: Planned[] = []
  const perDay: Record<string, number> = {}
  const minutesPicked: number[] = []
  let lastAt = -Infinity

  for (const c of raw) {
    const key = dateKey(new Date(c.at))
    const rounded = Math.round(c.at / 60_000)
    if (!c.snooze) {
      if (
        !options.ignoreDailyLimit &&
        settings.dailyLimit > 0 &&
        (perDay[key] ?? 0) >= settings.dailyLimit
      ) {
        continue
      }
      if (minutesPicked.includes(rounded)) continue
      if (picked.length > 0 && c.at - lastAt < settings.minGap * 60_000) continue
    }

    picked.push({ reminder: c.reminder, copy: c.copy, at: c.at })
    minutesPicked.push(rounded)
    perDay[key] = (perDay[key] ?? 0) + 1
    lastAt = c.at
    if (picked.length >= options.cap) break
  }

  return picked
}

/**
 * 算出未来若干小时内的候选并合并成最多 MAX_SCHEDULED 条通知。
 * 优先级冲突：同一分钟内 priority 数字小者胜出（排序时已处理）。
 */
export function planSchedule(
  state: AppState,
  nowMs = Date.now(),
  options?: { lookAheadHours?: number; ignoreDailyLimit?: boolean },
): Planned[] {
  const until = nowMs + (options?.lookAheadHours ?? WINDOW_HOURS) * 3600_000
  return buildPlan(state, nowMs, until, {
    cap: MAX_SCHEDULED,
    ignoreDailyLimit: options?.ignoreDailyLimit ?? false,
  })
}

/**
 * 展开未来 hours 小时的全部候选（不做 MAX_SCHEDULED 截断），
 * 与 planSchedule 共用同一套筛选规则，只用于 UI 时间线展示。
 */
export function fullPlan(state: AppState, nowMs = Date.now(), hours = 24): Planned[] {
  return buildPlan(state, nowMs, nowMs + hours * 3600_000, {
    cap: Infinity,
    ignoreDailyLimit: false,
  })
}

/** 最近一跳 */
export function nextTask(schedule: Planned[], nowMs = Date.now()): Planned | null {
  const future = schedule.filter((s) => s.at > nowMs)
  if (future.length === 0) return null
  future.sort((a, b) => a.at - b.at)
  return future[0]
}

/** snooze 到静默段内时顺延到静默结束时刻 */
export function shiftOutOfQuiet(settings: Settings, atMs: number): number {
  if (!settings.quietEnabled) return atMs
  const d = dayjs(atMs)
  const { start, end } = quietWindow(settings)
  const min = d.hour() * 60 + d.minute()
  if (!isQuietNow(min, start, end)) return atMs

  // 静默结束时刻作为顺延目标
  return atTime(d, settings.quietEnd, true).valueOf()
}

/** 今日「已响应」次数（ok 计入；snooze 也计入发生过；dismiss 不计） */
export function respondedToday(state: AppState, when = new Date()): number {
  const key = dateKey(dayjs(when))
  return state.logs.filter((l) => dateKey(dayjs(l.at)) === key && l.result !== 'dismiss').length
}

/** 把一个 reminder 时钟映射到「下一次该响的时刻」（用于「调成每小时」类自适应动作） */
export function withIntervalHours(r: Reminder, hoursMinutes: number): Reminder {
  if (r.trigger.type === 'times') {
    // 时段内随机 -> 换成间隔，保持窗口不变
    return { ...r, trigger: { type: 'interval', minutes: hoursMinutes } }
  }
  return { ...r, trigger: { type: 'interval', minutes: hoursMinutes } }
}
