/** Cash, burn and runway for the public companies on the /nuclear page, from SEC XBRL company facts. */

export type Fact = { start?: string; end: string; val: number; fy?: number; fp?: string; form: string; filed: string }
export type Facts = Record<string, Fact[]>

const DAY = 86_400_000
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY)

/** One fact per (start, end) period, keeping the most recently filed value (later filings can restate). */
export function dedupe(facts: Fact[]): Fact[] {
  const byPeriod = new Map<string, Fact>()
  for (const f of facts) {
    const k = `${f.start ?? ''}|${f.end}`
    const prev = byPeriod.get(k)
    if (!prev || f.filed > prev.filed) byPeriod.set(k, f)
  }
  return [...byPeriod.values()].sort((a, b) => a.end.localeCompare(b.end))
}

/** Latest point-in-time value (balance sheet items such as cash). */
export function latestInstant(facts: Fact[] | undefined): Fact | null {
  const xs = dedupe((facts ?? []).filter((f) => !f.start))
  return xs.at(-1) ?? null
}

export type Ttm = { val: number; end: string; method: 'annual' | 'ttm' }

/**
 * Trailing twelve months for a flow item (cash flow or income statement).
 * Takes the latest full fiscal year, then rolls it forward with any later year-to-date figure:
 * TTM = FY + YTD(this year) - YTD(same period last year).
 */
export function trailingTwelveMonths(facts: Fact[] | undefined): Ttm | null {
  const xs = dedupe((facts ?? []).filter((f) => f.start))
  const annual = xs.filter((f) => {
    const d = days(f.start!, f.end)
    return d >= 350 && d <= 380
  })
  const fy = annual.at(-1)
  if (!fy) return null
  const ytd = xs
    .filter((f) => f.end > fy.end && days(fy.end, f.start!) >= 0 && days(fy.end, f.start!) <= 3 && days(f.start!, f.end) < 350)
    .at(-1)
  if (!ytd) return { val: fy.val, end: fy.end, method: 'annual' }
  const len = days(ytd.start!, ytd.end)
  const prior = xs.find(
    (f) => days(fy.start!, f.start!) >= -3 && days(fy.start!, f.start!) <= 3 && Math.abs(days(f.start!, f.end) - len) <= 7,
  )
  if (!prior) return { val: fy.val, end: fy.end, method: 'annual' }
  return { val: fy.val + ytd.val - prior.val, end: ytd.end, method: 'ttm' }
}

const SHORT_TERM = ['ShortTermInvestments', 'MarketableSecuritiesCurrent', 'AvailableForSaleSecuritiesDebtSecuritiesCurrent']
const REVENUE = ['Revenues', 'RevenueFromContractWithCustomerExcludingAssessedTax']

export type Snapshot = {
  asOf: string | null
  liquidity: number | null
  revenue: number | null
  netIncome: number | null
  /** Positive = cash going out per year (operating cash flow minus capital spending). Negative = generating cash. */
  annualBurn: number | null
  runwayMonths: number | null
  burnMethod: Ttm['method'] | null
}

export function snapshot(facts: Facts): Snapshot {
  const cash = latestInstant(facts.CashAndCashEquivalentsAtCarryingValue)
  let liquidity: number | null = cash?.val ?? null
  if (cash) {
    for (const c of SHORT_TERM) {
      const st = latestInstant(facts[c])
      if (st && st.end === cash.end) {
        liquidity! += st.val
        break
      }
    }
  }

  const ocf = trailingTwelveMonths(facts.NetCashProvidedByUsedInOperatingActivities)
  const capex = trailingTwelveMonths(facts.PaymentsToAcquirePropertyPlantAndEquipment)
  const annualBurn = ocf ? -ocf.val + (capex?.val ?? 0) : null
  const runwayMonths = liquidity != null && annualBurn != null && annualBurn > 0 ? (liquidity / annualBurn) * 12 : null

  const revenue = REVENUE.map((c) => trailingTwelveMonths(facts[c])).find((r) => r != null) ?? null
  const netIncome = trailingTwelveMonths(facts.NetIncomeLoss)

  return {
    asOf: cash?.end ?? null,
    liquidity,
    revenue: revenue?.val ?? null,
    netIncome: netIncome?.val ?? null,
    annualBurn,
    runwayMonths,
    burnMethod: ocf?.method ?? null,
  }
}
