import type { Financials } from '@/lib/financials'
import type { AnalysisModule, Metric, ModuleResult, RatingCategory, RatingResult } from './types'

/**
 * Screening rubric. Every metric maps to a 0-100 tier score through the tables below; a category is
 * the mean of its available metric scores; the composite is the mean of available categories.
 * Banks get their own rubric (bank balance sheets are mostly debt by design, and operating cash flow
 * swings with lending, so the industrial tests misread them). Both rubrics add a "Vs. industry"
 * category from the selected industry's averages, so picking an industry changes the score.
 * It is a transparent rules-based screen, not a recommendation to buy, sell or hold anything.
 */
type Table = {
  label: string
  /** [threshold, score]: higher-is-better tables use value >= threshold; `lower` tables use value <= threshold. */
  tiers: [number, number][]
  floor: number
  pct?: boolean
  lower?: boolean
  /** Which rubric shows this table. */
  rubric: 'industrial' | 'bank'
}

export const RUBRIC_TABLES: Record<string, Table> = {
  'operating-margin': { label: 'Operating margin', tiers: [[0.25, 100], [0.15, 80], [0.08, 60], [0, 35]], floor: 10, pct: true, rubric: 'industrial' },
  roa: { label: 'Return on assets', tiers: [[0.1, 100], [0.05, 75], [0.02, 50], [0, 30]], floor: 10, pct: true, rubric: 'industrial' },
  'current-ratio': { label: 'Current ratio', tiers: [[2, 100], [1.5, 80], [1, 55]], floor: 25, rubric: 'industrial' },
  'liabilities-assets': { label: 'Liabilities / assets', tiers: [[0.4, 100], [0.6, 75], [0.8, 50]], floor: 25, pct: true, lower: true, rubric: 'industrial' },
  'interest-coverage': { label: 'Interest coverage', tiers: [[10, 100], [5, 80], [2, 55], [1, 30]], floor: 10, rubric: 'industrial' },
  'ocf-ni': { label: 'OCF / net income', tiers: [[1.1, 100], [0.9, 80], [0.6, 55], [0.0001, 35]], floor: 10, rubric: 'industrial' },
  'fcf-margin': { label: 'FCF margin', tiers: [[0.15, 100], [0.08, 80], [0.03, 60], [0, 40]], floor: 10, pct: true, rubric: 'industrial' },
  'rev-growth': { label: 'Revenue growth', tiers: [[0.2, 100], [0.1, 80], [0.03, 60], [0, 40]], floor: 15, pct: true, rubric: 'industrial' },
  'oi-growth': { label: 'Operating income growth', tiers: [[0.2, 100], [0.1, 80], [0.03, 60], [0, 40]], floor: 15, pct: true, rubric: 'industrial' },
  piotroski: { label: 'Piotroski F-score', tiers: [[8, 100], [6, 75], [4, 50], [2, 30]], floor: 10, rubric: 'industrial' },
  altman: { label: "Altman Z''", tiers: [[2.6, 100], [1.1, 55]], floor: 10, rubric: 'industrial' },
  // Banks. Thresholds follow common supervisory and analyst rules of thumb: ROA ~1% and ROE ~10-12% are
  // healthy, an efficiency ratio under 60% is good, equity of 8%+ of assets is well capitalized.
  'bank-roa': { label: 'Return on assets', tiers: [[0.012, 100], [0.009, 80], [0.006, 55], [0, 30]], floor: 10, pct: true, rubric: 'bank' },
  'bank-roe': { label: 'Return on equity', tiers: [[0.15, 100], [0.11, 80], [0.07, 55], [0, 30]], floor: 10, pct: true, rubric: 'bank' },
  'bank-efficiency': { label: 'Efficiency ratio', tiers: [[0.55, 100], [0.6, 80], [0.7, 55], [0.8, 30]], floor: 10, pct: true, lower: true, rubric: 'bank' },
  'bank-equity-assets': { label: 'Equity / assets', tiers: [[0.1, 100], [0.08, 80], [0.06, 55], [0.04, 30]], floor: 10, pct: true, rubric: 'bank' },
  'bank-provision': { label: 'Credit loss provision / revenue', tiers: [[0.05, 100], [0.1, 75], [0.15, 50], [0.25, 25]], floor: 10, pct: true, lower: true, rubric: 'bank' },
  'bank-rev-growth': { label: 'Revenue growth', tiers: [[0.1, 100], [0.05, 80], [0.02, 60], [0, 45]], floor: 20, pct: true, rubric: 'bank' },
  'bank-ni-growth': { label: 'Net income growth', tiers: [[0.1, 100], [0.05, 80], [0, 60], [-0.05, 45]], floor: 20, pct: true, rubric: 'bank' },
}

function tierScore(table: string, value: number): number {
  const t = RUBRIC_TABLES[table]
  for (const [threshold, score] of t.tiers) if (t.lower ? value <= threshold : value >= threshold) return score
  return t.floor
}

/** 0-100 rubric score for one metric under the industrial rubric, or null when the metric is not part of it. */
export function scoreMetric(id: string, value: number | null): number | null {
  if (value === null || RUBRIC_TABLES[id]?.rubric !== 'industrial') return null
  return tierScore(id, value)
}

type Category = { id: string; label: string; metrics: { metric: string; table: string }[] }
const m = (metric: string, table = metric) => ({ metric, table })

const INDUSTRIAL: Category[] = [
  { id: 'profitability', label: 'Profitability', metrics: [m('operating-margin'), m('roa')] },
  { id: 'balance', label: 'Balance sheet', metrics: [m('current-ratio'), m('liabilities-assets'), m('interest-coverage')] },
  { id: 'cash', label: 'Cash flow', metrics: [m('ocf-ni'), m('fcf-margin')] },
  { id: 'growth', label: 'Growth', metrics: [m('rev-growth'), m('oi-growth')] },
  { id: 'quality', label: 'Quality & distress', metrics: [m('piotroski'), m('altman')] },
]

const BANK: Category[] = [
  { id: 'profitability', label: 'Profitability', metrics: [m('roa', 'bank-roa'), m('roe', 'bank-roe')] },
  { id: 'efficiency', label: 'Efficiency', metrics: [m('efficiency', 'bank-efficiency')] },
  { id: 'capital', label: 'Capital', metrics: [m('equity-assets', 'bank-equity-assets')] },
  { id: 'credit', label: 'Credit quality', metrics: [m('provision-rev', 'bank-provision')] },
  { id: 'growth', label: 'Growth', metrics: [m('rev-growth', 'bank-rev-growth'), m('ni-growth', 'bank-ni-growth')] },
]

/** Industry rows that describe the business (valuation multiples are left out: cheap is not healthy). */
const INDUSTRY_ROWS = ['ind-gross-margin', 'ind-operating-margin', 'ind-ebitda-margin', 'ind-net-margin', 'ind-roe', 'ind-debt-capital', 'ind-interest-coverage', 'ind-debt-ebitda']
const READ_SCORE = { Favorable: 100, 'On par': 65, Unfavorable: 25 } as const

const fmtVal = (table: string, v: number) =>
  table === 'piotroski' ? `${v} / 9` : RUBRIC_TABLES[table]?.pct ? `${(v * 100).toFixed(1)}%` : v.toFixed(2)

/** Same test normalize uses for banks: interest income instead of cost of revenue, no current assets. */
export const isBank = (fin: Pick<Financials, 'cur' | 'bsCur'>) => !!(fin.cur.netInterestIncome && !fin.cur.grossProfit && !fin.bsCur.currentAssets)

export function computeRating(results: Record<string, ModuleResult>, opts: { bank?: boolean } = {}): RatingResult {
  const all = Object.values(results).flatMap((r) => r.metrics)
  const get = (id: string): Metric | undefined => all.find((x) => x.id === id)
  let providerInputs = 0
  const categories: RatingCategory[] = (opts.bank ? BANK : INDUSTRIAL).map((c) => {
    const parts: { score: number; text: string }[] = []
    for (const { metric, table } of c.metrics) {
      const x = get(metric)
      if (!x || x.value === null) continue
      if (x.source === 'provider') providerInputs++
      const s = tierScore(table, x.value)
      parts.push({ score: s, text: `${RUBRIC_TABLES[table].label} ${fmtVal(table, x.value)} -> ${s}` })
    }
    return { id: c.id, label: c.label, score: parts.length ? parts.reduce((a, p) => a + p.score, 0) / parts.length : null, basis: parts.map((p) => p.text) }
  })

  // Vs. industry: how the company reads against the selected industry's averages.
  const vs: { score: number; text: string }[] = []
  for (const id of INDUSTRY_ROWS) {
    const row = results.industry?.metrics.find((x) => x.id === id)
    const read = row?.compare?.read
    if (!row || row.value === null || !read || read === 'n/a') continue
    vs.push({ score: READ_SCORE[read], text: `${row.label}: ${read.toLowerCase()} -> ${READ_SCORE[read]}` })
  }
  // Needs at least two comparisons, so one stray row cannot swing the composite.
  categories.push({
    id: 'industry',
    label: 'Vs. industry',
    score: vs.length >= 2 ? vs.reduce((a, p) => a + p.score, 0) / vs.length : null,
    basis: vs.map((p) => p.text),
  })

  const used = categories.filter((c) => c.score !== null)
  const composite = used.length >= 2 ? used.reduce((a, c) => a + (c.score as number), 0) / used.length : null
  const tier: RatingResult['tier'] =
    composite === null ? 'Insufficient data' : composite >= 75 ? 'Strong' : composite >= 60 ? 'Solid' : composite >= 45 ? 'Mixed' : 'Weak'
  return { composite, tier, categories, used: used.length, total: categories.length, providerInputs }
}

export const rating: AnalysisModule = {
  id: 'rating',
  title: 'Screening rating',
  description: 'Composite of the other modules. A screen, not advice.',
  requires: [],
  run(fin, prior) {
    const bank = isBank(fin)
    const r = computeRating(prior, { bank })
    if (bank) r.note = 'Scored with the bank rubric: returns, efficiency, capital, credit losses and growth.'
    return { id: 'rating', title: 'Screening rating', metrics: [], notes: [], rating: r }
  },
}
