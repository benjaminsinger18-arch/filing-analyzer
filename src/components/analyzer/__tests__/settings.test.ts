import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, parseSettings, usd } from '../settings'

describe('parseSettings', () => {
  it('returns defaults when nothing is stored', () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS)
  })

  it('migrates the old disabled-modules and theme keys', () => {
    const s = parseSettings(null, { modules: '["bank","market"]', theme: 'dark' })
    expect(s.disabledModules).toEqual(['bank', 'market'])
    expect(s.theme).toBe('dark')
  })

  it('ignores the old keys once a settings object exists', () => {
    const s = parseSettings(JSON.stringify({ theme: 'light' }), { modules: '["bank"]', theme: 'dark' })
    expect(s.theme).toBe('light')
    expect(s.disabledModules).toEqual([])
  })

  it('falls back field by field on bad or partial data', () => {
    const s = parseSettings(JSON.stringify({ theme: 'neon', density: 'compact', panels: { rating: false, chart: 'yes' }, disabledModules: ['bank', 3], autoPrice: 'no' }))
    expect(s.theme).toBe('light')
    expect(s.density).toBe('compact')
    expect(s.panels.rating).toBe(false)
    expect(s.panels.chart).toBe(true)
    expect(s.disabledModules).toEqual(['bank'])
    expect(s.autoPrice).toBe(true)
  })

  it('survives broken JSON', () => {
    expect(parseSettings('{oops')).toEqual(DEFAULT_SETTINGS)
  })
})

describe('usd', () => {
  it('formats short and full', () => {
    expect(usd(94_827_000_000, 'short')).toBe('$94.83B')
    expect(usd(94_827_000_000, 'full')).toBe('$94,827,000,000')
  })
})
