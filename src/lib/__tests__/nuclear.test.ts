import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import facts from '@/data/nuclear/facts.json'
import { PUBLIC_COMPANIES } from '@/data/nuclear/public'
import { burnHistory, cashSeries, CONCEPTS, dedupe, latestInstant, liquidityHistory, quarterly, shareGrowth, snapshot, trailingTwelveMonths, type Fact } from '../nuclear'

const f = (start: string | undefined, end: string, val: number, filed = '2026-01-01'): Fact => ({ start, end, val, form: '10-Q', filed })

describe('dedupe', () => {
  it('keeps the latest filed value for a period', () => {
    const xs = dedupe([f('2025-01-01', '2025-12-31', 10, '2026-02-01'), f('2025-01-01', '2025-12-31', 12, '2026-11-01')])
    expect(xs).toHaveLength(1)
    expect(xs[0].val).toBe(12)
  })
})

describe('latestInstant', () => {
  it('ignores duration facts and returns the newest balance', () => {
    expect(latestInstant([f(undefined, '2026-03-31', 5), f(undefined, '2026-09-30', 7), f('2026-01-01', '2026-12-31', 99)])?.val).toBe(7)
  })
  it('returns null with no data', () => {
    expect(latestInstant(undefined)).toBeNull()
  })
})

describe('trailingTwelveMonths', () => {
  it('rolls the fiscal year forward with year-to-date figures', () => {
    const facts = [
      f('2025-01-01', '2025-12-31', -100), // FY2025
      f('2025-01-01', '2025-09-30', -70), // 9M 2025
      f('2026-01-01', '2026-09-30', -90), // 9M 2026
    ]
    expect(trailingTwelveMonths(facts)).toEqual({ val: -120, end: '2026-09-30', method: 'ttm' })
  })
  it('falls back to the annual figure when there is no later quarter', () => {
    expect(trailingTwelveMonths([f('2025-01-01', '2025-12-31', -100)])).toEqual({ val: -100, end: '2025-12-31', method: 'annual' })
  })
  it('handles fiscal years that do not start in January', () => {
    const facts = [f('2024-07-01', '2025-06-30', 200), f('2024-07-01', '2024-12-31', 90), f('2025-07-01', '2025-12-31', 120)]
    expect(trailingTwelveMonths(facts)?.val).toBe(230)
  })
  it('returns null without an annual figure', () => {
    expect(trailingTwelveMonths([f('2026-01-01', '2026-03-31', -5)])).toBeNull()
  })
})

describe('snapshot', () => {
  it('computes liquidity, burn and runway', () => {
    const s = snapshot({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2025-12-31', 300)],
      ShortTermInvestments: [f(undefined, '2025-12-31', 100)],
      NetCashProvidedByUsedInOperatingActivities: [f('2025-01-01', '2025-12-31', -80)],
      PaymentsToAcquirePropertyPlantAndEquipment: [f('2025-01-01', '2025-12-31', 20)],
    })
    expect(s.liquidity).toBe(400)
    expect(s.annualBurn).toBe(100)
    expect(s.runwayMonths).toBe(48)
  })
  it('counts long-term investments such as Treasuries maturing in over a year', () => {
    const s = snapshot({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2025-12-31', 500)],
      ShortTermInvestments: [f(undefined, '2025-12-31', 400)],
      LongTermInvestments: [f(undefined, '2025-12-31', 900), f(undefined, '2025-06-30', 50)],
      NetCashProvidedByUsedInOperatingActivities: [f('2025-01-01', '2025-12-31', -600)],
    })
    expect(s.liquidity).toBe(1800)
    expect(s.runwayMonths).toBe(36)
  })
  it('reports no runway for a cash-generating company', () => {
    const s = snapshot({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2025-12-31', 300)],
      NetCashProvidedByUsedInOperatingActivities: [f('2025-01-01', '2025-12-31', 500)],
    })
    expect(s.annualBurn).toBe(-500)
    expect(s.runwayMonths).toBeNull()
  })
})

describe('shareGrowth', () => {
  it('compares the latest quarter with the same quarter a year earlier', () => {
    const facts = [f('2025-07-01', '2025-09-30', 100), f('2026-04-01', '2026-06-30', 110), f('2026-07-01', '2026-09-30', 125)]
    expect(shareGrowth(facts)).toBeCloseTo(0.25)
  })
  it('ignores year-to-date periods and needs a year-ago quarter', () => {
    expect(shareGrowth([f('2026-01-01', '2026-09-30', 120), f('2026-07-01', '2026-09-30', 125)])).toBeNull()
  })
})

describe('liquidityHistory', () => {
  it('adds short-term investments on matching dates, oldest first', () => {
    const h = liquidityHistory({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-06-30', 50), f(undefined, '2026-09-30', 40)],
      ShortTermInvestments: [f(undefined, '2026-09-30', 10)],
    })
    expect(h).toEqual([
      { end: '2026-06-30', val: 50 },
      { end: '2026-09-30', val: 50 },
    ])
  })
})

describe('newly listed companies (no fiscal year on file)', () => {
  const q = [f('2026-01-01', '2026-03-31', -30), f('2026-01-01', '2026-09-30', -90), f('2026-07-01', '2026-09-30', -40)]
  it('annualizes the longest year-to-date figure on the latest date', () => {
    const t = trailingTwelveMonths(q, 'annualize')
    expect(t?.method).toBe('annualized')
    expect(t?.val).toBeCloseTo((-90 * 365) / 272)
  })
  it('keeps the year-to-date figure unscaled for money raised', () => {
    expect(trailingTwelveMonths(q, 'ytd')).toEqual({ val: -90, end: '2026-09-30', method: 'ytd' })
  })
  it('gives a runway from annualized burn', () => {
    const s = snapshot({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-09-30', 730)],
      NetCashProvidedByUsedInOperatingActivities: [f('2026-01-01', '2026-06-30', -181)],
    })
    expect(s.burnMethod).toBe('annualized')
    expect(s.runwayMonths).toBeCloseTo(24, 0)
  })
})

describe('cashSeries', () => {
  it('fills a missing quarter from the total including restricted cash', () => {
    const xs = cashSeries({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-06-30', 100)],
      CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents: [f(undefined, '2026-06-30', 103), f(undefined, '2026-09-30', 90)],
    })
    expect(xs.map((x) => x.val)).toEqual([100, 90])
  })
  it('ignores a plain-cash fact far below the total (a mis-tag)', () => {
    const xs = cashSeries({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2025-12-31', 2)],
      CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents: [f(undefined, '2025-12-31', 201)],
    })
    expect(xs[0].val).toBe(201)
  })
})

describe('quarterly', () => {
  it('uses three-month figures and derives the rest from year-to-date differences', () => {
    const xs = quarterly([
      f('2025-01-01', '2025-03-31', -10),
      f('2025-01-01', '2025-06-30', -25),
      f('2025-01-01', '2025-09-30', -45),
      f('2025-07-01', '2025-09-30', -20),
      f('2025-01-01', '2025-12-31', -70),
    ])
    expect(xs).toEqual([
      { end: '2025-03-31', val: -10 },
      { end: '2025-06-30', val: -15 },
      { end: '2025-09-30', val: -20 },
      { end: '2025-12-31', val: -25 },
    ])
  })
  it('turns operating cash flow and capex into quarterly burn', () => {
    const b = burnHistory({
      NetCashProvidedByUsedInOperatingActivities: [f('2026-01-01', '2026-03-31', -10), f('2026-01-01', '2026-06-30', -30)],
      PaymentsToAcquirePropertyPlantAndEquipment: [f('2026-01-01', '2026-03-31', 1), f('2026-01-01', '2026-06-30', 4)],
    })
    expect(b).toEqual([
      { end: '2026-03-31', val: 11 },
      { end: '2026-06-30', val: 23 },
    ])
  })
})

describe('snapshot concept fallbacks', () => {
  const base = {
    CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-09-30', 100)],
    NetCashProvidedByUsedInOperatingActivities: [f('2025-10-01', '2026-09-30', -50)],
  }
  it('uses the freshest of several capex tags', () => {
    const s = snapshot({
      ...base,
      PaymentsToAcquirePropertyPlantAndEquipment: [f('2024-10-01', '2025-09-30', 999)],
      PaymentsToAcquireProductiveAssets: [f('2025-10-01', '2026-09-30', 10)],
    })
    expect(s.annualBurn).toBe(60)
  })
  it('drops flows that end long before the balance-sheet date', () => {
    const s = snapshot({ ...base, ProceedsFromIssuanceOfCommonStock: [f('2024-01-01', '2024-12-31', 40)] })
    expect(s.raised12m).toBeNull()
  })
  it('falls back to the equity statement for stock sales', () => {
    const s = snapshot({ ...base, StockIssuedDuringPeriodValueNewIssues: [f('2025-10-01', '2026-09-30', 70)] })
    expect(s.raised12m).toBe(70)
  })
  it('does not add re-tagged raises together', () => {
    const s = snapshot({
      ...base,
      ProceedsFromIssuanceOfCommonStock: [f('2026-01-01', '2026-03-31', 80)],
      ProceedsFromIssuanceOfPrivatePlacement: [f('2026-01-01', '2026-09-30', 80)],
    })
    expect(s.raised12m).toBe(80)
  })
})

describe('data files stay in sync', () => {
  const script = readFileSync(new URL('../../../scripts/build-nuclear.mjs', import.meta.url), 'utf8')
  const tickers = [...script.match(/const TICKERS = \[([^\]]*)\]/)![1].matchAll(/'([A-Z]+)'/g)].map((m) => m[1])
  it('build script, company list and facts.json name the same tickers', () => {
    expect(new Set(tickers)).toEqual(new Set(Object.keys(PUBLIC_COMPANIES)))
    expect(new Set(Object.keys(facts.companies))).toEqual(new Set(tickers))
  })
  it('build script fetches every concept the page reads', () => {
    for (const c of CONCEPTS) expect(script).toContain(`'${c}'`)
  })
  it('every public company has cash and burn, so none drops off the page', () => {
    for (const [t, c] of Object.entries(facts.companies)) {
      const s = snapshot(c.facts as Parameters<typeof snapshot>[0])
      expect(s.liquidity, t).not.toBeNull()
      expect(s.annualBurn, t).not.toBeNull()
    }
  })
})
