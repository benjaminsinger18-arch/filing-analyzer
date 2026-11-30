import type { Snapshot } from '@/lib/nuclear'

export type PublicRow = Snapshot & { ticker: string; name: string }

/** Runway below this many months is flagged as at risk. */
export const RISK_MONTHS = 24

export const usdM = (v: number | null) => (v == null ? 'n/a' : `$${(v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 })}M`)

export const usdCompact = (v: number) =>
  v >= 1e9 ? `$${(v / 1e9).toLocaleString('en-US', { maximumFractionDigits: 1 })}B` : `$${(v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 })}M`

export const fmtDate = (d: string | null) =>
  d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'n/a'
