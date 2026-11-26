import dayjs from 'dayjs'

/** HH:mm -> {hour, minute} */
export function parseHMS(hms: string): { hour: number; minute: number } {
  const [h, m] = hms.split(':').map((v) => parseInt(v, 10))
  return { hour: Number.isFinite(h) ? h : 0, minute: Number.isFinite(m) ? m : 0 }
}

/** 当天某 HH:mm 的日期对象；当 willClamp=false 时若已过则推到明天 */
export function atTime(base: dayjs.Dayjs, hms: string, forwardOnly = false): dayjs.Dayjs {
  const { hour, minute } = parseHMS(hms)
  const d = base.hour(hour).minute(minute).second(0).millisecond(0)
  if (forwardOnly && d.valueOf() <= base.valueOf()) {
    return d.add(1, 'day')
  }
  return d
}

/** 判断某天（按本地时区）是否命中 days 白名单，weekday: 0=周日 */
export function isAllowedDay(days: number[], weekday: number): boolean {
  return days.includes(weekday)
}

/** HH:mm 处于某时段内（分钟数比较，跨零点不处理，用于同一自然日） */
export function withinRange(now: number, start: number, end: number): boolean {
  return now >= start && now <= end
}

export function minutesOf(date: Date | dayjs.Dayjs): number {
  const d = date instanceof Date ? date : date.toDate()
  return d.getHours() * 60 + d.getMinutes()
}

/** 静默时段判断：支持跨零点 */
export function isQuietNow(nowMin: number, startMin: number, endMin: number): boolean {
  if (startMin === endMin) return true
  if (startMin < endMin) return nowMin >= startMin && nowMin < endMin
  // 跨零点，例如 22:00-08:00
  return nowMin >= startMin || nowMin < endMin
}
