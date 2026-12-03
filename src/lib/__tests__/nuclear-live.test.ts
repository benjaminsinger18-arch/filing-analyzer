import { describe, expect, it } from 'vitest'
import { parseEiaGeneration, parseEiaOutages, parseFema, parseFredCsv, parseOwidCsv, parseRss, parseYahooChart } from '../nuclear-live'

// Fixtures are trimmed copies of real responses captured 2026-12-03.

describe('parseFema', () => {
  const t = Date.parse('2026-12-03T12:00:00Z')
  const fema = {
    features: [
      {
        attributes: {
          reactor_name: 'Byron 2', power_plant: 'Byron', state: 'IL', power: 97, report_date: t, latitude: 42.07, longitude: -89.28,
          location: '17 miles SW of Rockford,\u00a0\u00a0IL', owner_operator: 'Constellation', reactor_type: 'PWR', mwe: 1136, nrc_site_url: 'https://www.nrc.gov/info-finder/reactors/byro2.html',
        },
      },
      { attributes: { reactor_name: 'Catawba 1', power_plant: 'Catawba', state: 'SC', power: 100, report_date: t, latitude: 35.05, longitude: -81.07 } },
      { attributes: { reactor_name: 'Palisades', power_plant: 'Palisades', state: 'MI', power: 0, report_date: t, latitude: 42.32, longitude: -86.31 } },
      { attributes: { reactor_name: 'No coords', power: 100, report_date: t } },
    ],
  }
  it('summarizes the fleet and skips rows without coordinates', () => {
    const f = parseFema(fema)!
    expect(f.reactors).toHaveLength(3)
    expect(f.asOf).toBe('2026-12-03')
    expect(f.avgPower).toBeCloseTo(197 / 3)
    expect(f.atFull).toBe(1)
    expect(f.offline).toBe(1)
  })
  it('cleans the location text and keeps only NRC links', () => {
    const r = parseFema(fema)!.reactors[0]
    expect(r).toMatchObject({ location: '17 miles SW of Rockford, IL', operator: 'Constellation', type: 'PWR', mwe: 1136, nrcUrl: 'https://www.nrc.gov/info-finder/reactors/byro2.html' })
    expect(parseFema(fema)!.reactors[1].nrcUrl).toBeNull()
  })
  it('returns null for errors and empty input', () => {
    expect(parseFema({ error: { code: 400 } })).toBeNull()
    expect(parseFema(null)).toBeNull()
    expect(parseFema({ features: [] })).toBeNull()
  })
})

describe('parseFredCsv', () => {
  const csv = 'observation_date,PURANUSDM\n2015-10-01,36.1\n2016-10-01,.\n2026-09-01,72.47\n2026-10-01,72.88\n'
  it('drops missing values and keeps the last ten years', () => {
    expect(parseFredCsv(csv)).toEqual([
      { date: '2026-09-01', val: 72.47 },
      { date: '2026-10-01', val: 72.88 },
    ])
    expect(parseFredCsv(csv, 20)?.[0]).toEqual({ date: '2015-10-01', val: 36.1 })
  })
  it('returns null for an error page or nothing', () => {
    expect(parseFredCsv('<html>Access Denied</html>')).toBeNull()
    expect(parseFredCsv(null)).toBeNull()
  })
})

describe('parseOwidCsv', () => {
  const csv = 'Entity,Code,Year,Nuclear\nASEAN (Ember),,2001,0\nFrance,FRA,2025,67.1\nWorld,OWID_WRL,1999,17\nWorld,OWID_WRL,2025,8.85\n'
  it('keeps the chosen countries from 2000 on', () => {
    expect(parseOwidCsv(csv)).toEqual({ France: [{ year: 2025, val: 67.1 }], World: [{ year: 2025, val: 8.85 }] })
  })
  it('returns null when nothing matches', () => {
    expect(parseOwidCsv('Entity,Code,Year,Nuclear\n')).toBeNull()
  })
})

describe('parseYahooChart', () => {
  it('computes the one-year change from weekly closes, skipping gaps', () => {
    const j = { chart: { result: [{ indicators: { quote: [{ close: [10, null, 12, 15] }] } }] } }
    expect(parseYahooChart(j)).toEqual({ points: [10, 12, 15], change1y: 0.5, last: 15 })
  })
  it('returns null for an error', () => {
    expect(parseYahooChart({ chart: { result: null, error: { code: 'Not Found' } } })).toBeNull()
  })
})

describe('parseRss', () => {
  const xml = `<rss><channel><title>Google News</title>
    <item><title>X-energy and Centrica Secure UK Pipeline Endorsement - POWER Magazine</title><link>https://news.google.com/rss/articles/abc</link><pubDate>Wed, 02 Dec 2026 14:00:00 GMT</pubDate><source url="https://www.powermag.com">POWER Magazine</source></item>
    <item><title>GE Vernova sees 5-10 year window for SMR costs &amp; scale - Utility Dive</title><link>https://news.google.com/rss/articles/def</link><pubDate>Tue, 01 Dec 2026 09:00:00 GMT</pubDate><source url="https://www.utilitydive.com">Utility Dive</source></item>
    <item><title>X-energy and Centrica Secure UK Pipeline Endorsement - POWER Magazine</title><link>https://news.google.com/rss/articles/dup</link><pubDate>Wed, 02 Dec 2026 15:00:00 GMT</pubDate><source url="https://x">POWER Magazine</source></item>
    <item><title>Bad link</title><link>javascript:alert(1)</link></item>
  </channel></rss>`
  it('strips the outlet suffix, decodes entities, drops duplicates and unsafe links', () => {
    const h = parseRss(xml)!
    expect(h).toHaveLength(2)
    expect(h[0]).toEqual({ title: 'X-energy and Centrica Secure UK Pipeline Endorsement', source: 'POWER Magazine', link: 'https://news.google.com/rss/articles/abc', date: '2026-12-02T14:00:00.000Z' })
    expect(h[1].title).toBe('GE Vernova sees 5-10 year window for SMR costs & scale')
  })
  it('returns null with no items', () => {
    expect(parseRss('<rss><channel></channel></rss>')).toBeNull()
  })
})

describe('EIA', () => {
  it('orders daily outages oldest first and keeps capacity', () => {
    const j = {
      response: {
        data: [
          { period: '2026-12-03', capacity: '100056.7', outage: '8936.589', percentOutage: '8.93' },
          { period: '2026-12-02', capacity: '100056.7', outage: '7020.102', percentOutage: '7.02' },
        ],
      },
    }
    expect(parseEiaOutages(j)).toEqual({
      points: [
        { date: '2026-12-02', pct: 7.02, mw: 7020.102 },
        { date: '2026-12-03', pct: 8.93, mw: 8936.589 },
      ],
      capacityMw: 100056.7,
    })
  })
  it('turns monthly NUC and ALL rows into TWh and share', () => {
    const j = {
      response: {
        data: [
          { period: '2026-09', fueltypeid: 'ALL', generation: '394918.36' },
          { period: '2026-09', fueltypeid: 'NUC', generation: '64719.69' },
          { period: '2026-08', fueltypeid: 'NUC', generation: '70661.11' },
        ],
      },
    }
    const g = parseEiaGeneration(j)!
    expect(g.points).toHaveLength(1)
    expect(g.points[0].twh).toBeCloseTo(64.72, 2)
    expect(g.points[0].share).toBeCloseTo(0.1639, 3)
  })
  it('returns null for an API error (bad key)', () => {
    expect(parseEiaOutages({ error: 'API_KEY_INVALID' })).toBeNull()
    expect(parseEiaGeneration(null)).toBeNull()
  })
})
