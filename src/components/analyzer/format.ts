import type { Metric, RatingResult } from '@/modules/types'

export function formatMetric(m: Metric): string {
  if (m.value === null) return 'n/a'
  const v = m.value
  switch (m.unit) {
    case '%': return `${(v * 100).toFixed(1)}%`
    case 'x': return `${v.toFixed(2)}x`
    case 'days': return `${Math.round(v)} d`
    case 'usd': return compactUsd(v)
    case 'score': return m.id === 'piotroski' ? `${v} / 9` : v.toFixed(2)
    default: return String(v)
  }
}

/** A metric split into its number and its unit, so tables can align numbers and show the unit in its own column. */
export function metricParts(m: Metric): { num: string; unit: string } {
  if (m.value === null) return { num: 'n/a', unit: '' }
  const v = m.value
  switch (m.unit) {
    case '%': return { num: (v * 100).toFixed(1), unit: '%' }
    case 'pts': return { num: v.toFixed(1), unit: 'pts' }
    case 'x': return { num: v.toFixed(2), unit: '×' }
    case 'days': return { num: String(Math.round(v)), unit: 'days' }
    case 'usd': {
      const c = compactUsd(v)
      const hit = c.match(/^(-?)\$([\d.,]+)([KMBT]?)$/)
      return hit ? { num: `${hit[1]}${hit[2]}`, unit: `$${hit[3]}` } : { num: c, unit: '' }
    }
    case 'score': return m.id === 'piotroski' ? { num: String(v), unit: 'of 9' } : { num: v.toFixed(2), unit: 'score' }
    default: return { num: String(v), unit: '' }
  }
}

export const compactUsd = (v: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 }).format(v)

// Middle scores (45-59) are plain: neutral text and a gray bar, so only green and red carry meaning.
export const scoreTone = (s: number | null) => (s === null ? 'text-(--muted)' : s >= 60 ? 'text-(--up)' : s >= 45 ? 'text-(--fg)' : 'text-(--down)')
export const scoreDepth = (s: number) => (s >= 60 ? 'var(--depth-up)' : s >= 45 ? 'color-mix(in srgb, var(--muted) 25%, transparent)' : 'var(--depth-down)')
export const tierTone: Record<RatingResult['tier'], string> = {
  Strong: 'bg-(--up-bg) text-(--up)',
  Solid: 'bg-(--up-bg) text-(--up)',
  Mixed: 'bg-(--warn-bg) text-(--warn)',
  Weak: 'bg-(--down-bg) text-(--down)',
  'Insufficient data': 'bg-(--panel-2) text-(--muted)',
}
