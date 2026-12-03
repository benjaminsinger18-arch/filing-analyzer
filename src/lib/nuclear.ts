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

/**
 * How a twelve-month figure was built:
 * - `annual`: the latest fiscal year as reported.
 * - `ttm`: fiscal year rolled forward with later year-to-date figures.
 * - `annualized`: no fiscal year on file yet (newly listed), so the year-to-date figure scaled to 12 months.
 * - `ytd`: no fiscal year on file, so the year-to-date figure as is (used for money raised, which should not be scaled).
 */
export type Ttm = { val: number; end: string; method: 'annual' | 'ttm' | 'annualized' | 'ytd' }

/** What to do when there is no full fiscal year to start from. */
type Fallback = 'none' | 'annualize' | 'ytd'

/**
 * Trailing twelve months for a flow item (cash flow or income statement).
 * Takes the latest full fiscal year, then rolls it forward with any later year-to-date figure:
 * TTM = FY + YTD(this year) - YTD(same period last year).
 */
export function trailingTwelveMonths(facts: Fact[] | undefined, fallback: Fallback = 'none'): Ttm | null {
  const xs = dedupe((facts ?? []).filter((f) => f.start))
  const annual = xs.filter((f) => {
    const d = days(f.start!, f.end)
    return d >= 350 && d <= 380
  })
  const fy = annual.at(-1)
  if (!fy) {
    if (fallback === 'none') return null
    // Newly listed: latest year-to-date figure of at least a quarter.
    const latest = xs.filter((f) => days(f.start!, f.end) >= 80).at(-1)?.end
    const ytd = xs.filter((f) => f.end === latest).sort((a, b) => days(a.start!, a.end) - days(b.start!, b.end)).at(-1)
    if (!ytd) return null
    if (fallback === 'ytd') return { val: ytd.val, end: ytd.end, method: 'ytd' }
    return { val: (ytd.val * 365) / days(ytd.start!, ytd.end), end: ytd.end, method: 'annualized' }
  }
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

/**
 * Twelve-month figure from the freshest of several alternative concepts (companies tag the same line
 * differently, and some switch tags over time). Ties go to the earlier concept in the list.
 */
function freshestTtm(facts: Facts, concepts: string[], fallback: Fallback = 'none'): Ttm | null {
  let best: Ttm | null = null
  for (const c of concepts) {
    const t = trailingTwelveMonths(facts[c], fallback)
    if (t && (!best || t.end > best.end)) best = t
  }
  return best
}

/**
 * Cash at each balance-sheet date. Uses plain cash and equivalents; where a filing only tagged the
 * total including restricted cash (it happens on single quarters), that total fills the gap. Also falls back
 * to the total when plain cash is under half of it: restricted cash is never most of the balance for these
 * companies, so that pattern is a mis-tagged fact (Lightbridge once tagged $2 against a $202M total).
 */
export function cashSeries(facts: Facts): Fact[] {
  const [plain, total] = CASH.map((c) => new Map(dedupe((facts[c] ?? []).filter((x) => !x.start)).map((f) => [f.end, f])))
  const ends = [...new Set([...plain.keys(), ...total.keys()])].sort()
  return ends.map((end) => {
    const p = plain.get(end)
    const t = total.get(end)
    return p && (!t || p.val >= t.val / 2) ? p : t!
  })
}

const CASH = ['CashAndCashEquivalentsAtCarryingValue', 'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents']
const SHORT_TERM = [
  'ShortTermInvestments',
  'MarketableSecuritiesCurrent',
  'AvailableForSaleSecuritiesDebtSecuritiesCurrent',
  'DebtSecuritiesAvailableForSaleExcludingAccruedInterestCurrent',
  'HeldToMaturitySecuritiesCurrent',
]
const LONG_TERM = [
  'LongTermInvestments',
  'AvailableForSaleSecuritiesDebtSecuritiesNoncurrent',
  'MarketableSecuritiesNoncurrent',
  'DebtSecuritiesAvailableForSaleExcludingAccruedInterestNoncurrent',
]
const OPERATING = ['NetCashProvidedByUsedInOperatingActivities']
const CAPEX = ['PaymentsToAcquirePropertyPlantAndEquipment', 'PaymentsToAcquireProductiveAssets', 'PaymentsToAcquireMachineryAndEquipment']
/** Cash-flow lines for money raised by selling stock. Alternatives: the freshest one wins, never summed (filers re-tag the same raise). */
const EQUITY_RAISED = [
  'ProceedsFromIssuanceOfCommonStock',
  'ProceedsFromIssuanceOrSaleOfEquity',
  'ProceedsFromIssuanceInitialPublicOffering',
  'ProceedsFromIssuanceOfPrivatePlacement',
]
/** Equity-statement line, used only when a company reports stock sales nowhere in its cash-flow tags (e.g. NuScale). */
const EQUITY_ISSUED = ['StockIssuedDuringPeriodValueNewIssues']
const SHARES = [
  'WeightedAverageNumberOfSharesOutstandingBasic',
  'WeightedAverageNumberOfShareOutstandingBasicAndDiluted',
  'WeightedAverageNumberOfDilutedSharesOutstanding',
]
const REVENUE = ['Revenues', 'RevenueFromContractWithCustomerExcludingAssessedTax']
const RND = ['ResearchAndDevelopmentExpense']
const SBC = ['ShareBasedCompensation']
const DEBT = ['LongTermDebt', 'LongTermDebtNoncurrent']

/** Every concept the page reads. The build script keeps exactly these. */
export const CONCEPTS = [...new Set([...CASH, ...SHORT_TERM, ...LONG_TERM, ...OPERATING, ...CAPEX, ...EQUITY_RAISED, ...EQUITY_ISSUED, ...SHARES, ...REVENUE, ...RND, ...SBC, ...DEBT, 'NetIncomeLoss'])]

/** First concept in `concepts` with a balance on `end` (concepts are alternatives, so never added together). */
function investmentsAt(facts: Facts, concepts: string[], end: string): number {
  for (const c of concepts) {
    const hit = dedupe((facts[c] ?? []).filter((f) => !f.start)).find((f) => f.end === end)
    if (hit) return hit.val
  }
  return 0
}

const liquidityAt = (facts: Facts, cash: Fact) => cash.val + investmentsAt(facts, SHORT_TERM, cash.end) + investmentsAt(facts, LONG_TERM, cash.end)

/** Cash plus short- and long-term investments at each balance-sheet date, oldest first (last `n` dates). */
export function liquidityHistory(facts: Facts, n = 8): { end: string; val: number }[] {
  return cashSeries(facts)
    .slice(-n)
    .map((c) => ({ end: c.end, val: liquidityAt(facts, c) }))
}

/**
 * Single-quarter values for a flow item, oldest first. Uses three-month figures where filed, and otherwise
 * the difference between consecutive year-to-date figures (so Q4 = full year - nine months).
 */
export function quarterly(facts: Fact[] | undefined): { end: string; val: number }[] {
  const xs = dedupe((facts ?? []).filter((f) => f.start))
  const out = new Map<string, number>()
  for (const f of xs) {
    const len = days(f.start!, f.end)
    if (len >= 80 && len <= 100) out.set(f.end, f.val)
  }
  for (const f of xs) {
    if (out.has(f.end)) continue
    const len = days(f.start!, f.end)
    if (len <= 100) continue
    const prev = xs.find((g) => g.start === f.start && g.end < f.end && Math.abs(days(g.end, f.end) - 91) <= 10)
    if (prev) out.set(f.end, f.val - prev.val)
  }
  return [...out].map(([end, val]) => ({ end, val })).sort((a, b) => a.end.localeCompare(b.end))
}

/** Quarterly burn (operating cash outflow + capital spending), oldest first. Positive = cash going out. */
export function burnHistory(facts: Facts, n = 8): { end: string; val: number }[] {
  const ops = OPERATING.map((c) => quarterly(facts[c])).find((q) => q.length) ?? []
  const capex = new Map<string, number>()
  for (const c of [...CAPEX].reverse()) for (const q of quarterly(facts[c])) capex.set(q.end, q.val)
  return ops.slice(-n).map((q) => ({ end: q.end, val: -q.val + (capex.get(q.end) ?? 0) }))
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

export type Snapshot = {
  asOf: string | null
  liquidity: number | null
  revenue: number | null
  netIncome: number | null
  /** Positive = cash going out per year (operating cash flow minus capital spending). Negative = generating cash. */
  annualBurn: number | null
  runwayMonths: number | null
  burnMethod: Ttm['method'] | null
  /** Cash raised from selling stock over the trailing twelve months (or year to date if newly listed). */
  raised12m: number | null
  raisedMethod: Ttm['method'] | null
  /** Year-over-year growth in weighted-average shares (dilution). */
  shareGrowthYoY: number | null
  history: { end: string; val: number }[]
  burnHistory: { end: string; val: number }[]
  /** Research and development spending, last 12 months. */
  rnd: number | null
  /** Stock-based compensation, last 12 months (a non-cash cost paid in new shares). */
  sbc: number | null
  /** Long-term debt on the cash date. */
  debt: number | null
}

/** Flows ending this long before the balance-sheet date are treated as stale and left out. */
const STALE_DAYS = 120

export function snapshot(facts: Facts): Snapshot {
  const cash = cashSeries(facts).at(-1) ?? null
  // Cash + marketable investments, short- and long-term (e.g. Treasuries maturing in over a year), on the cash date.
  const liquidity: number | null = cash ? liquidityAt(facts, cash) : null
  const fresh = (t: Ttm | null) => (t && (!cash || days(t.end, cash.end) <= STALE_DAYS) ? t : null)

  const ocf = fresh(freshestTtm(facts, OPERATING, 'annualize'))
  const capex = fresh(freshestTtm(facts, CAPEX, 'annualize'))
  const annualBurn = ocf ? -ocf.val + (capex?.val ?? 0) : null
  const runwayMonths = liquidity != null && annualBurn != null && annualBurn > 0 ? (liquidity / annualBurn) * 12 : null

  const revenue = fresh(freshestTtm(facts, REVENUE))
  const netIncome = fresh(freshestTtm(facts, ['NetIncomeLoss']))
  const raised = fresh(freshestTtm(facts, EQUITY_RAISED, 'ytd')) ?? fresh(freshestTtm(facts, EQUITY_ISSUED, 'ytd'))
  const shares = SHARES.map((c) => shareGrowth(facts[c])).find((g) => g != null) ?? null
  const rnd = fresh(freshestTtm(facts, RND, 'annualize'))
  const sbc = fresh(freshestTtm(facts, SBC, 'annualize'))
  const debt = cash ? (DEBT.map((c) => dedupe((facts[c] ?? []).filter((f) => !f.start)).find((f) => f.end === cash.end)).find((f) => f)?.val ?? null) : null

  return {
    asOf: cash?.end ?? null,
    liquidity,
    revenue: revenue?.val ?? null,
    netIncome: netIncome?.val ?? null,
    annualBurn,
    runwayMonths,
    burnMethod: ocf?.method ?? null,
    raised12m: raised && raised.val > 0 ? raised.val : null,
    raisedMethod: raised && raised.val > 0 ? raised.method : null,
    shareGrowthYoY: shares,
    history: liquidityHistory(facts),
    burnHistory: burnHistory(facts),
    rnd: rnd?.val ?? null,
    sbc: sbc?.val ?? null,
    debt,
  }
}
