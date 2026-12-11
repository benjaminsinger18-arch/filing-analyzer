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
    expect(p?.tags).toEqual([
      { icon: 'growth', text: '+43% revenue' },
      { icon: 'margin', text: '66% gross margin' },
      { icon: 'fcf', text: 'FCF +10%' },
      { icon: 'losses', text: 'Margin +14 pts' },
    ])
  })

  it('flags a slow-growing loss-maker with few offsets', () => {
    const p = readPotential({ 'rev-growth': 0.02, 'gross-margin': 0.2, 'operating-margin': -0.1, 'net-margin': -0.12, 'fcf-margin': -0.05 }, {}, 100, -200)
    expect(p?.tone).toBe('watch')
    expect(p?.points[0]).toMatch(/only 2%/)
    expect(p?.points.some((t) => t.includes('under 1 year'))).toBe(true)
    expect(p?.tags.length).toBe(p?.points.length)
    expect(p?.tags[0]).toEqual({ icon: 'slow', text: 'Slow growth 2%' })
    expect(p?.tags).toContainEqual({ icon: 'runway', text: '<1 yr cash' })
  })

  it('stays quiet for a profitable, slow-growing company', () => {
    expect(readPotential({ 'rev-growth': 0.05, 'operating-margin': 0.3, 'net-margin': 0.25 })).toBeNull()
  })

  it('notes a profitable fast grower', () => {
    const p = readPotential({ 'rev-growth': 0.3, 'operating-margin': 0.2, 'net-margin': 0.15 })
    expect(p?.tone).toBe('good')
    expect(p?.tags).toEqual([{ icon: 'growth', text: '+30% revenue' }])
  })

  it('counts long runway as a strength', () => {
    const p = readPotential({ 'rev-growth': 0.25, 'gross-margin': 0.6, 'operating-margin': -0.4, 'net-margin': -0.4, 'fcf-margin': -0.3 }, {}, 1000, -100)
    expect(p?.tone).toBe('good')
    expect(p?.points.some((t) => t.includes('10+ years'))).toBe(true)
    expect(p?.tags.length).toBe(p?.points.length)
    expect(p?.tags).toContainEqual({ icon: 'runway', text: '10+ yrs cash' })
  })

  it('keeps every tag at 3 words or fewer', () => {
    const p = readPotential({ 'rev-growth': 0.25, 'gross-margin': 0.6, 'operating-margin': -0.2, 'net-margin': -0.3, 'fcf-margin': 0.05 }, { 'operating-margin': -0.3 }, 500, -100)
    expect(p?.tags.length).toBe(p?.points.length)
    for (const tag of p?.tags ?? []) expect(tag.text.split(' ').length).toBeLessThanOrEqual(3)
  })
})
