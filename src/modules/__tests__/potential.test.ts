import { describe, expect, it } from 'vitest'
import { readPotential } from '../potential'

describe('readPotential', () => {
  it('calls a fast-growing, cash-generative loss-maker strong potential (Snowflake-like)', () => {
    const p = readPotential(
      { 'rev-growth': 0.43, 'gross-margin': 0.66, 'operating-margin': -0.129, 'net-margin': -0.132, 'fcf-margin': 0.103 },
      { 'operating-margin': -0.271 },
    )
    expect(p?.tone).toBe('good')
    expect(p?.label).toBe('Losing money, strong potential')
    expect(p?.points.length).toBe(4)
  })

  it('flags a slow-growing loss-maker with few offsets', () => {
    const p = readPotential({ 'rev-growth': 0.02, 'gross-margin': 0.2, 'operating-margin': -0.1, 'net-margin': -0.12, 'fcf-margin': -0.05 }, {}, 100, -200)
    expect(p?.tone).toBe('watch')
    expect(p?.points[0]).toMatch(/only 2%/)
    expect(p?.points.some((t) => t.includes('under 1 year'))).toBe(true)
  })

  it('stays quiet for a profitable, slow-growing company', () => {
    expect(readPotential({ 'rev-growth': 0.05, 'operating-margin': 0.3, 'net-margin': 0.25 })).toBeNull()
  })

  it('notes a profitable fast grower', () => {
    expect(readPotential({ 'rev-growth': 0.3, 'operating-margin': 0.2, 'net-margin': 0.15 })?.tone).toBe('good')
  })

  it('counts long runway as a strength', () => {
    const p = readPotential({ 'rev-growth': 0.25, 'gross-margin': 0.6, 'operating-margin': -0.4, 'net-margin': -0.4, 'fcf-margin': -0.3 }, {}, 1000, -100)
    expect(p?.tone).toBe('good')
    expect(p?.points.some((t) => t.includes('10+ years'))).toBe(true)
  })
})
