/** 稳定的伪随机数生成器（按字符串种子），保证同一天同一提醒的随机时刻可复现 */
export function hashSeed(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export function mulberry32(seed: number): () => number {
  let a = seed
  return function next() {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** 在 [min,max) 内取 n 个升序随机整数（不重样，去重后可能少于 n） */
export function randomSlots(rand: () => number, min: number, max: number, n: number): number[] {
  const span = max - min
  const picked = new Set<number>()
  if (span <= 0) return []
  for (let i = 0; i < n; i += 1) {
    picked.add(Math.floor(rand() * span) + min)
  }
  return Array.from(picked).sort((a, b) => a - b)
}
