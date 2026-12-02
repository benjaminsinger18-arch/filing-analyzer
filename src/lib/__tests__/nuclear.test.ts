import { describe, expect, it } from 'vitest'
import { dedupe, latestInstant, liquidityHistory, shareGrowth, snapshot, trailingTwelveMonths, type Fact } from '../nuclear'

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
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-09-30', 300)],
      ShortTermInvestments: [f(undefined, '2026-09-30', 100)],
      NetCashProvidedByUsedInOperatingActivities: [f('2025-01-01', '2025-12-31', -80)],
      PaymentsToAcquirePropertyPlantAndEquipment: [f('2025-01-01', '2025-12-31', 20)],
    })
    expect(s.liquidity).toBe(400)
    expect(s.annualBurn).toBe(100)
    expect(s.runwayMonths).toBe(48)
  })
  it('counts long-term investments such as Treasuries maturing in over a year', () => {
    const s = snapshot({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-09-30', 500)],
      ShortTermInvestments: [f(undefined, '2026-09-30', 400)],
      LongTermInvestments: [f(undefined, '2026-09-30', 900), f(undefined, '2026-06-30', 50)],
      NetCashProvidedByUsedInOperatingActivities: [f('2025-01-01', '2025-12-31', -600)],
    })
    expect(s.liquidity).toBe(1800)
    expect(s.runwayMonths).toBe(36)
  })
  it('reports no runway for a cash-generating company', () => {
    const s = snapshot({
      CashAndCashEquivalentsAtCarryingValue: [f(undefined, '2026-09-30', 300)],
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
