/**
 * Live feeds for the /nuclear page. Every source is free; only EIA needs a (free) key, read from
 * EIA_API_KEY on the server and never sent to the browser. Each fetcher returns null on any failure,
 * so its panel is simply left out ("show only data we have"). Parsers are pure and exported for tests.
 */

/** When the page was generated (server side; the page regenerates hourly). */
export const generatedAt = () => Date.now()

/** Refresh live feeds at most hourly (Next.js data cache / ISR). */
const HOUR = 3600

async function getText(url: string, init?: RequestInit): Promise<string | null> {
  try {
    const res = await fetch(url, { ...init, next: { revalidate: HOUR } })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

async function getJson(url: string, init?: RequestInit): Promise<unknown> {
  const t = await getText(url, init)
  if (t == null) return null
  try {
    return JSON.parse(t)
  } catch {
    return null
  }
}

/* ---------------------------------- US reactor fleet (FEMA / NRC daily status) ---------------------------------- */

export type Reactor = {
  name: string
  plant: string
  state: string
  lat: number
  lon: number
  power: number
  /** NRC description, e.g. "12 miles WSW of San Luis Obispo, CA". */
  location: string
  operator: string
  /** Reactor design, e.g. "PWR" or "BWR". */
  type: string
  /** Rated electrical output, megawatts. */
  mwe: number | null
  nrcUrl: string | null
}
export type Fleet = { reactors: Reactor[]; asOf: string; avgPower: number; atFull: number; offline: number }

const FEMA_URL =
  'https://gis.fema.gov/arcgis/rest/services/Partner/Nuclear_Plant_Power_Reactor_Status/FeatureServer/0/query?where=1%3D1&outFields=reactor_name,power_plant,state,power,report_date,latitude,longitude,location,owner_operator,reactor_type,mwe,nrc_site_url&returnGeometry=false&f=json'

export function parseFema(json: unknown): Fleet | null {
  const features = (json as { features?: { attributes?: Record<string, unknown> }[] })?.features
  if (!Array.isArray(features)) return null
  let latest = 0
  const reactors: Reactor[] = []
  for (const f of features) {
    const a = f.attributes ?? {}
    const power = a.power
    const lat = a.latitude
    const lon = a.longitude
    if (typeof power !== 'number' || typeof lat !== 'number' || typeof lon !== 'number') continue
    if (typeof a.report_date === 'number') latest = Math.max(latest, a.report_date)
    const text = (v: unknown) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim() : '')
    const url = text(a.nrc_site_url)
    reactors.push({
      name: text(a.reactor_name),
      plant: text(a.power_plant),
      state: text(a.state),
      lat,
      lon,
      power,
      location: text(a.location),
      operator: text(a.owner_operator),
      type: text(a.reactor_type),
      mwe: typeof a.mwe === 'number' && a.mwe > 0 ? a.mwe : null,
      // Only link to the NRC's own site.
      nrcUrl: /^https:\/\/(www\.)?nrc\.gov\//.test(url) ? url : null,
    })
  }
  if (!reactors.length || !latest) return null
  return {
    reactors: reactors.sort((x, y) => x.name.localeCompare(y.name)),
    asOf: new Date(latest).toISOString().slice(0, 10),
    avgPower: reactors.reduce((s, r) => s + r.power, 0) / reactors.length,
    atFull: reactors.filter((r) => r.power >= 100).length,
    offline: reactors.filter((r) => r.power === 0).length,
  }
}

export const getFleet = async () => parseFema(await getJson(FEMA_URL))

/* ---------------------------------- Uranium price (FRED / IMF, monthly) ---------------------------------- */

export type Point = { date: string; val: number }

export function parseFredCsv(csv: string | null, sinceYears = 10): Point[] | null {
  if (!csv) return null
  const rows = csv.trim().split(/\r?\n/).slice(1)
  const pts = rows
    .map((r) => r.split(','))
    .filter(([d, v]) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? '') && v !== '.' && Number.isFinite(Number(v)))
    .map(([d, v]) => ({ date: d, val: Number(v) }))
  if (!pts.length) return null
  const cutoff = `${Number(pts.at(-1)!.date.slice(0, 4)) - sinceYears}${pts.at(-1)!.date.slice(4)}`
  return pts.filter((p) => p.date >= cutoff)
}

export const getUranium = async () => parseFredCsv(await getText('https://fred.stlouisfed.org/graph/fredgraph.csv?id=PURANUSDM'))

/* ---------------------------------- Nuclear share of electricity (Our World in Data / Ember) ---------------------------------- */

export const SHARE_ENTITIES = ['World', 'United States', 'France', 'China'] as const
export type Share = Record<string, { year: number; val: number }[]>

export function parseOwidCsv(csv: string | null, entities: readonly string[] = SHARE_ENTITIES, sinceYear = 2000): Share | null {
  if (!csv) return null
  const out: Share = {}
  for (const line of csv.trim().split(/\r?\n/).slice(1)) {
    // Entity names here have no commas, so a plain split is safe.
    const [entity, , year, val] = line.split(',')
    if (!entities.includes(entity) || Number(year) < sinceYear || !Number.isFinite(Number(val)) || val === '') continue
    ;(out[entity] ??= []).push({ year: Number(year), val: Number(val) })
  }
  return Object.keys(out).length ? out : null
}

export const getNuclearShare = async () =>
  parseOwidCsv(await getText('https://ourworldindata.org/grapher/share-electricity-nuclear.csv', { headers: { 'User-Agent': 'Mozilla/5.0' } }))

/* ---------------------------------- Share prices, 1 year weekly (Yahoo chart endpoint) ---------------------------------- */

export type PriceLine = { points: number[]; change1y: number | null; last: number }

export function parseYahooChart(json: unknown): PriceLine | null {
  const r = (json as { chart?: { result?: { indicators?: { quote?: { close?: (number | null)[] }[] } }[] } })?.chart?.result?.[0]
  const closes = (r?.indicators?.quote?.[0]?.close ?? []).filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
  if (closes.length < 2) return null
  return { points: closes, change1y: closes[0] > 0 ? closes.at(-1)! / closes[0] - 1 : null, last: closes.at(-1)! }
}

export async function getPriceLines(tickers: string[]): Promise<Record<string, PriceLine>> {
  const out: Record<string, PriceLine> = {}
  await Promise.all(
    tickers.map(async (t) => {
      const line = parseYahooChart(
        await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(t)}?range=1y&interval=1wk`, { headers: { 'User-Agent': 'Mozilla/5.0' } }),
      )
      if (line) out[t] = line
    }),
  )
  return out
}

/* ---------------------------------- Headlines (Google News RSS search) ---------------------------------- */

export type Headline = { title: string; source: string; link: string; date: string }

const decode = (s: string) =>
  s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim()

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`))
  return m ? decode(m[1]) : ''
}

/** Titles, outlets, dates and links only: no article text is stored or shown. */
export function parseRss(xml: string | null, limit = 8): Headline[] | null {
  if (!xml) return null
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? []
  const out: Headline[] = []
  const seen = new Set<string>()
  for (const it of items) {
    const source = tag(it, 'source')
    let title = tag(it, 'title')
    // Google News appends " - Outlet" to every title; the outlet is shown separately.
    if (source && title.endsWith(` - ${source}`)) title = title.slice(0, -(source.length + 3))
    const link = tag(it, 'link')
    const date = tag(it, 'pubDate')
    if (!title || !/^https?:\/\//.test(link) || seen.has(title.toLowerCase())) continue
    seen.add(title.toLowerCase())
    out.push({ title, source, link, date: Number.isNaN(Date.parse(date)) ? '' : new Date(date).toISOString() })
    if (out.length >= limit) break
  }
  return out.length ? out : null
}

const NEWS_QUERY = '"advanced nuclear" OR "small modular reactor" OR "microreactor" OR "nuclear fusion"'
export const getNews = async () =>
  parseRss(
    await getText(`https://news.google.com/rss/search?q=${encodeURIComponent(NEWS_QUERY)}+when:14d&hl=en-US&gl=US&ceid=US:en`, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
    }),
  )

/* ---------------------------------- EIA: daily outages and monthly generation (free key) ---------------------------------- */

export type Outages = { points: { date: string; pct: number; mw: number }[]; capacityMw: number }
export type Generation = { points: { month: string; twh: number; share: number }[] }

type EiaRow = Record<string, string | number | null>
const eiaRows = (json: unknown): EiaRow[] | null => {
  const d = (json as { response?: { data?: EiaRow[] } })?.response?.data
  return Array.isArray(d) && d.length ? d : null
}

export function parseEiaOutages(json: unknown): Outages | null {
  const rows = eiaRows(json)
  if (!rows) return null
  const points = rows
    .map((r) => ({ date: String(r.period), pct: Number(r.percentOutage), mw: Number(r.outage), cap: Number(r.capacity) }))
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Number.isFinite(p.pct) && Number.isFinite(p.mw))
    .sort((a, b) => a.date.localeCompare(b.date))
  if (!points.length) return null
  return { points: points.map(({ date, pct, mw }) => ({ date, pct, mw })), capacityMw: points.at(-1)!.cap }
}

/** Monthly US nuclear generation and its share of all generation (rows come as NUC and ALL per month). */
export function parseEiaGeneration(json: unknown): Generation | null {
  const rows = eiaRows(json)
  if (!rows) return null
  const byMonth = new Map<string, { nuc?: number; all?: number }>()
  for (const r of rows) {
    const m = byMonth.get(String(r.period)) ?? {}
    const v = Number(r.generation)
    if (!Number.isFinite(v)) continue
    if (r.fueltypeid === 'NUC') m.nuc = v
    if (r.fueltypeid === 'ALL') m.all = v
    byMonth.set(String(r.period), m)
  }
  const points = [...byMonth]
    .filter(([, m]) => m.nuc != null && m.all)
    // EIA reports thousand MWh; 1,000 thousand MWh = 1 TWh.
    .map(([month, m]) => ({ month, twh: m.nuc! / 1000, share: m.nuc! / m.all! }))
    .sort((a, b) => a.month.localeCompare(b.month))
  return points.length ? { points } : null
}

const eia = (path: string, query: string) => {
  const key = process.env.EIA_API_KEY
  if (!key) return Promise.resolve(null)
  return getJson(`https://api.eia.gov/v2/${path}/data/?api_key=${encodeURIComponent(key)}&${query}`)
}

export const getEiaOutages = async () =>
  parseEiaOutages(
    await eia(
      'nuclear-outages/us-nuclear-outages',
      'frequency=daily&data[0]=capacity&data[1]=outage&data[2]=percentOutage&sort[0][column]=period&sort[0][direction]=desc&length=365',
    ),
  )

export const getEiaGeneration = async () =>
  parseEiaGeneration(
    await eia(
      'electricity/electric-power-operational-data',
      'frequency=monthly&data[0]=generation&facets[fueltypeid][]=NUC&facets[fueltypeid][]=ALL&facets[location][]=US&facets[sectorid][]=99&sort[0][column]=period&sort[0][direction]=desc&length=48',
    ),
  )
