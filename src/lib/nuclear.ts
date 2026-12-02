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
const LONG_TERM = ['LongTermInvestments', 'AvailableForSaleSecuritiesDebtSecuritiesNoncurrent']
const EQUITY_RAISED = ['ProceedsFromIssuanceOfCommonStock', 'ProceedsFromIssuanceOrSaleOfEquity']

/** First concept in `concepts` with a balance on `end` (concepts are alternatives, so never added together). */
function investmentsAt(facts: Facts, concepts: string[], end: string): number {
  for (const c of concepts) {
    const hit = dedupe((facts[c] ?? []).filter((f) => !f.start)).find((f) => f.end === end)
    if (hit) return hit.val
  }
  return 0
}

/** Cash plus short- and long-term investments at each balance-sheet date, oldest first (last `n` dates). */
export function liquidityHistory(facts: Facts, n = 8): { end: string; val: number }[] {
  const cash = dedupe((facts.CashAndCashEquivalentsAtCarryingValue ?? []).filter((f) => !f.start))
  return cash.slice(-n).map((c) => ({ end: c.end, val: c.val + investmentsAt(facts, SHORT_TERM, c.end) + investmentsAt(facts, LONG_TERM, c.end) }))
}

/**
 * Year-over-year growth in weighted-average basic shares, comparing the latest quarter with the
 * same quarter a year earlier. Positive = dilution.
 */
export function shareGrowth(facts: Fact[] | undefined): number | null {
  const qs = dedupe((facts ?? []).filter((f) => f.start && days(f.start, f.end) >= 80 && days(f.start, f.end) <= 100))
  const cur = qs.at(-1)
  if (!cur) return null
  const prior = qs.find((f) => Math.abs(days(f.end, cur.end) - 365) <= 10)
  return prior && prior.val > 0 ? cur.val / prior.val - 1 : null
}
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
  /** Cash raised from selling stock over the trailing twelve months; null if not reported as a standard line. */
  raised12m: number | null
  /** Year-over-year growth in weighted-average shares (dilution). */
  shareGrowthYoY: number | null
  history: { end: string; val: number }[]
}

export function snapshot(facts: Facts): Snapshot {
  const cash = latestInstant(facts.CashAndCashEquivalentsAtCarryingValue)
  // Cash + marketable investments, short- and long-term (e.g. Treasuries maturing in over a year), on the cash date.
  const liquidity: number | null = cash ? cash.val + investmentsAt(facts, SHORT_TERM, cash.end) + investmentsAt(facts, LONG_TERM, cash.end) : null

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
    raised12m: EQUITY_RAISED.map((c) => trailingTwelveMonths(facts[c])).find((r) => r != null)?.val ?? null,
    shareGrowthYoY: shareGrowth(facts.WeightedAverageNumberOfSharesOutstandingBasic),
    history: liquidityHistory(facts),
  }
}
