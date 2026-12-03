import type { Snapshot } from '@/lib/nuclear'
import type { PublicCompany } from '@/data/nuclear/public'
import type { PriceLine } from '@/lib/nuclear-live'

export type FederalAward = { kind: 'contract' | 'grant'; amount: number; agency: string; start: string; description: string; url?: string }
export type Federal = { since: string; total: number; count: number; top: FederalAward[] }
export type FilingEvent = { date: string; items: string[]; url: string }

export type PublicRow = Snapshot &
  PublicCompany & {
    ticker: string
    cik: string
    /** Share price x cover-page shares outstanding; null when the filing gives no share count. */
    marketCap: number | null
    priceAsOf: string | null
    federal: Federal | null
    events: FilingEvent[]
    /** Weekly closes over the last year (Yahoo), when available. */
    stock: PriceLine | null
  }

/** Runway below this many months is flagged as at risk. */
export const RISK_MONTHS = 24

export const usdM = (v: number | null) => (v == null ? 'n/a' : `$${(v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 })}M`)

export const usdCompact = (v: number) => {
  const sign = v < 0 ? '-' : ''
  const a = Math.abs(v)
  return a >= 1e9
    ? `${sign}$${(a / 1e9).toLocaleString('en-US', { maximumFractionDigits: 1 })}B`
    : `${sign}$${(a / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 })}M`
}

export const pct = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`

export const fmtDate = (d: string | null) =>
  d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'n/a'

export const fmtDay = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })

/** Short label for a quarter-end date, e.g. "Sep '26". Month, not fiscal quarter, since fiscal years differ. */
export const quarterLabel = (d: string) =>
  `${new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })} '${d.slice(2, 4)}`
