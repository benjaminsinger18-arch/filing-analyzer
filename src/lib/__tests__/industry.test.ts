import { describe, expect, it } from 'vitest'
import benchmarks from '@/data/industry-benchmarks.json'
import { industryForSic } from '../industry'

describe('industryForSic', () => {
  it('maps SIC codes from SEC submissions to one industry', () => {
    expect(industryForSic('7372')).toBe('Software (System & Application)') // Snowflake (CIK 1640147), Microsoft
    expect(industryForSic(3571)).toBe('Computers/Peripherals') // Apple
    expect(industryForSic('6021')).toBe('Bank (Money Center)') // JPMorgan
    expect(industryForSic('2911')).toBe('Oil/Gas (Integrated)') // Exxon
  })

  it('sends every 737x code to Software', () => {
    for (let sic = 7370; sic <= 7379; sic++) expect(industryForSic(sic)).toBe('Software (System & Application)')
    expect(industryForSic(7311)).toBe('Advertising')
  })

  it('returns undefined for missing or unmapped codes', () => {
    expect(industryForSic(undefined)).toBeUndefined()
    expect(industryForSic('')).toBeUndefined()
    expect(industryForSic(9999)).toBeUndefined()
  })

  it('only names industries that have benchmark data', () => {
    const names = new Set(Object.keys(benchmarks.industries))
    for (let sic = 100; sic <= 9999; sic++) {
      const ind = industryForSic(sic)
      if (ind) expect(names.has(ind), `${sic} -> ${ind}`).toBe(true)
    }
  })
})
