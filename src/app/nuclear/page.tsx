import type { Metadata } from 'next'
import Link from 'next/link'
import { cacheLife } from 'next/cache'
import facts from '@/data/nuclear/facts.json'
import { PRIVATE_COMPANIES } from '@/data/nuclear/private'
import { PUBLIC_COMPANIES } from '@/data/nuclear/public'
import { PIPELINE } from '@/data/nuclear/pipeline'
import { snapshot, type Facts } from '@/lib/nuclear'
import { generatedAt, getEiaGeneration, getEiaOutages, getFleet, getNews, getNuclearShare, getPriceLines, getUranium } from '@/lib/nuclear-live'
import { fleetGeometry } from '@/lib/us-map'
import { Briefing, type Signal } from '@/components/nuclear/briefing'
import { FleetMap } from '@/components/nuclear/fleet-map'
import { News } from '@/components/nuclear/news'
import { Pipeline } from '@/components/nuclear/pipeline'
import { PrivateGrid } from '@/components/nuclear/private-grid'
import { PublicTable } from '@/components/nuclear/public-table'
import { RunwayChart } from '@/components/nuclear/runway-chart'
import { ShareChart } from '@/components/nuclear/share-chart'
import { TrendChart } from '@/components/nuclear/trend-chart'
import { fmtDate, fmtDay, pct, RISK_MONTHS, usdCompact, type Federal, type FilingEvent, type PublicRow } from '@/components/nuclear/types'

export const metadata: Metadata = {
  title: 'Advanced Nuclear Tracker',
  description:
    'Live US reactor fleet, uranium price, licensing pipeline and news, plus cash, runway, fundraising and federal awards for public advanced-nuclear companies.',
}


const daysBetween = (a: string, b: string) => Math.abs(Date.parse(b) - Date.parse(a)) / 86_400_000
const monthLabel = (d: string) => new Date(`${d.slice(0, 7)}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' })

type CompanyData = {
  name: string
  cik: string
  facts: Facts
  shares: { val: number; asOf: string } | null
  price: { val: number; asOf: string } | null
  federal: Federal | null
  events: FilingEvent[]
}

function Section({ kicker, title, note, children, className = '' }: { kicker: string; title: string; note?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`sheet p-5 sm:p-7 ${className}`}>
      <p className="kicker">{kicker}</p>
      <h2 className="mt-1 text-xl font-bold tracking-tight">{title}</h2>
      {note && <p className="mt-1 mb-5 text-sm text-(--muted)">{note}</p>}
      {!note && <div className="mb-5" />}
      {children}
    </section>
  )
}

export default async function NuclearPage() {
  // The whole page is cached and regenerated hourly (live feeds); SEC and award data are rebuilt nightly by a GitHub Action.
  'use cache'
  cacheLife('hours')
  const data = facts as unknown as { fetchedAt: string; companies: Record<string, CompanyData> }
  const tickers = Object.keys(data.companies).filter((t) => PUBLIC_COMPANIES[t])

  // All live feeds in parallel; any one failing just drops its panel.
  const [fleet, uranium, share, news, stocks, outages, generation] = await Promise.all([
    getFleet(),
    getUranium(),
    getNuclearShare(),
    getNews(),
    getPriceLines(tickers),
    getEiaOutages(),
    getEiaGeneration(),
  ])
  const now = generatedAt()

  // Only companies with complete cash and burn data are shown, so the page never prints a blank.
  const rows: PublicRow[] = tickers
    .map((ticker) => {
      const c = data.companies[ticker]
      const snap = snapshot(c.facts)
      // Cover-page share counts can go stale (a filer stops tagging them); only use one from within ~6 months of the balance sheet.
      const shares = c.shares && snap.asOf && daysBetween(c.shares.asOf, snap.asOf) <= 200 ? c.shares : null
      const stock = stocks[ticker] ?? null
      // Live price when the hourly feed has it, else the nightly build's price.
      const price = stock?.last ?? c.price?.val ?? null
      return {
        ticker,
        cik: c.cik,
        ...PUBLIC_COMPANIES[ticker],
        ...snap,
        marketCap: shares && price ? shares.val * price : null,
        priceAsOf: stock ? new Date(now).toISOString().slice(0, 10) : (c.price?.asOf ?? null),
        federal: c.federal,
        events: c.events ?? [],
        stock,
      }
    })
    .filter((r) => r.liquidity != null && r.annualBurn != null)

  const cash = rows.reduce((s, r) => s + (r.liquidity ?? 0), 0)
  const burn = rows.reduce((s, r) => s + Math.max(r.annualBurn!, 0), 0)
  const raised = rows.reduce((s, r) => s + (r.raised12m ?? 0), 0)
  const federal = rows.reduce((s, r) => s + (r.federal?.total ?? 0), 0)
  const byRunway = rows.filter((r) => r.runwayMonths != null).sort((a, b) => a.runwayMonths! - b.runwayMonths!)
  const shortest = byRunway[0]
  const atRisk = byRunway.filter((r) => r.runwayMonths! < RISK_MONTHS)
  const topRaiser = rows.filter((r) => r.raised12m).sort((a, b) => b.raised12m! - a.raised12m!)[0]
  // Share growth from listing or class conversions is not dilution from new stock sales, so those are left out.
  const topDilution = rows.filter((r) => r.shareGrowthYoY != null && !r.shareNote && !r.newlyListed).sort((a, b) => b.shareGrowthYoY! - a.shareGrowthYoY!)[0]
  const topFederal = rows.filter((r) => r.federal?.total).sort((a, b) => b.federal!.total - a.federal!.total)[0]
  const latestFiling = rows.map((r) => r.asOf).filter((d): d is string => !!d).sort().at(-1) ?? null
  const permits = PIPELINE.filter((p) => p.stage === 'Construction permit').length

  const uLast = uranium?.at(-1)
  const uPrev = uranium && uranium.length > 12 ? uranium.at(-13) : undefined
  const uYoY = uLast && uPrev ? uLast.val / uPrev.val - 1 : null
  const outageNow = outages?.points.at(-1)
  const genLast = generation?.points.at(-1)

  // Ticker strip: live first, then the tracker's own totals.
  const ticker: { label: string; value: string; live?: boolean }[] = []
  if (fleet) ticker.push({ label: 'US fleet output', value: `${fleet.avgPower.toFixed(1)}%`, live: true })
  if (fleet) ticker.push({ label: 'Reactors at full power', value: `${fleet.atFull} / ${fleet.reactors.length}`, live: true })
  if (outageNow) ticker.push({ label: 'Capacity offline', value: `${(outageNow.mw / 1000).toFixed(1)} GW`, live: true })
  if (uLast) ticker.push({ label: 'Uranium spot', value: `$${uLast.val.toFixed(2)}/lb` })
  if (genLast) ticker.push({ label: 'Nuclear share of US power', value: `${(genLast.share * 100).toFixed(1)}%` })
  ticker.push({ label: 'Cash tracked', value: usdCompact(cash) })
  ticker.push({ label: 'Federal awards', value: usdCompact(federal) })

  // Briefing: fixed rules over the numbers on this page.
  const signals: Signal[] = []
  if (fleet)
    signals.push({
      value: `${fleet.avgPower.toFixed(0)}%`,
      text: `average output across ${fleet.reactors.length} US reactors today; ${fleet.offline} offline${outageNow ? `, ${(outageNow.mw / 1000).toFixed(1)} GW of ${(outageNow.mw / 1000 / (outageNow.pct / 100)).toFixed(0)} GW out` : ''}.`,
      tone: fleet.avgPower >= 90 ? 'good' : 'watch',
    })
  if (shortest)
    signals.push({
      value: `${Math.round(shortest.runwayMonths!)} mo`,
      text: `of cash left at ${shortest.name}'s current burn, the shortest of the ${rows.length}.${atRisk.length > 1 ? ` ${atRisk.length} are under ${RISK_MONTHS} months.` : ''}`,
      tone: shortest.runwayMonths! < RISK_MONTHS ? 'risk' : 'watch',
    })
  if (topRaiser) signals.push({ value: usdCompact(topRaiser.raised12m!), text: `raised by ${topRaiser.name} from stock sales in the last 12 months, the most in the group.` })
  if (topFederal) signals.push({ value: usdCompact(topFederal.federal!.total), text: `in federal contracts and grants to ${topFederal.name} since 2019, the most of any company here.`, tone: 'good' })
  if (uLast && uYoY != null)
    signals.push({ value: pct(uYoY), text: `change in the uranium spot price over a year, now $${uLast.val.toFixed(2)}/lb (${fmtDate(uLast.date)}).`, tone: uYoY >= 0 ? 'good' : 'watch' })
  if (permits) signals.push({ value: String(permits), text: `advanced reactor construction permits issued by the NRC in 2026.`, tone: 'good' })
  if (topDilution && topDilution.shareGrowthYoY! > 0.05)
    signals.push({ value: pct(topDilution.shareGrowthYoY!), text: `growth in ${topDilution.name}'s share count in a year. New money comes from new shares.`, tone: 'watch' })

  const geo = fleet ? fleetGeometry(fleet.reactors) : null
  const derated = fleet ? fleet.reactors.filter((r) => r.power < 100).sort((a, b) => a.power - b.power) : []

  return (
    <main className="w-full px-4 pb-24 sm:px-8 2xl:px-12">
      {/* Hero */}
      <header className="relative overflow-hidden pt-12 pb-8 sm:pt-16">
        <div className="core -top-48 -left-24" aria-hidden />
        <p className="kicker flex items-center gap-2">
          <span className="live" aria-hidden /> Advanced nuclear tracker · live
        </p>
        <h1 className="mt-4 text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl 2xl:text-7xl">
          <span className="glow-text">Who can afford</span>
          <br />
          to build the reactors?
        </h1>
        <p className="mt-5 max-w-2xl text-lg text-(--muted)">
          Clean, always-on power needs capital. Live reactor output, uranium and licensing, next to the cash, burn and runway of {rows.length} public nuclear
          companies, straight from public data.
        </p>
      </header>

      {/* Ticker strip */}
      <div className="sheet grid grid-cols-2 divide-(--line) sm:grid-cols-4 xl:grid-cols-7 xl:divide-x" role="list" aria-label="Key figures">
        {ticker.map((t) => (
          <div key={t.label} role="listitem" className="px-4 py-3">
            <p className="flex items-center gap-1.5 text-[11px] tracking-wide text-(--faint) uppercase">
              {t.live && <span className="live scale-75" aria-label="live" />}
              {t.label}
            </p>
            <p className="num mt-1 text-xl font-semibold">{t.value}</p>
          </div>
        ))}
      </div>
      <p className="mono mt-2 text-[11px] text-(--faint)">
        {fleet ? `Reactor status ${fmtDay(fleet.asOf)} (NRC via FEMA)` : ''}
        {outageNow ? ` · outages ${fmtDay(outageNow.date)} (EIA)` : ''}
        {uLast ? ` · uranium ${fmtDate(uLast.date)} (IMF via FRED)` : ''} · filings through {fmtDate(latestFiling)} · SEC data refreshed {fmtDay(data.fetchedAt)}
      </p>

      {/* Fleet map + briefing */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {geo && fleet && (
          <Section kicker="▸ Live grid" title="The US reactor fleet right now" note={`Every commercial reactor and its output today, ${fmtDay(fleet.asOf)}. Hover or tab through a site.`}>
            <FleetMap geo={geo} />
            {derated.length > 0 && (
              <details className="mt-4 text-sm">
                <summary className="cursor-pointer text-(--muted) hover:text-(--ink)">
                  {derated.length} reactors below full power
                </summary>
                <ul className="mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {derated.map((r) => (
                    <li key={r.name} className="flex items-center justify-between gap-3 border-b border-(--line) py-1.5">
                      <span className="min-w-0">
                        <span className="block truncate">{r.name}</span>
                        <span className="block truncate text-xs text-(--faint)">{r.location || r.state}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="size-2.5 rounded-full" style={r.power === 0 ? { border: '2px solid var(--crit)' } : { background: 'var(--warn)' }} aria-hidden />
                        <span className="num">{r.power}%</span>
                        <span className="text-xs text-(--faint)">{r.power === 0 ? 'offline' : 'reduced'}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
            {outages && (
              <div className="mt-6">
                <p className="text-sm text-(--muted)">Share of US nuclear capacity offline, last 12 months (EIA). Spring and fall peaks are refueling season.</p>
                <TrendChart
                  id="outages"
                  data={outages.points.map((p) => ({ x: p.date, label: fmtDay(p.date), val: p.pct }))}
                  unit="percent"
                  height={150}
                  color="var(--warn)"
                  domainZero
                  ticks={6}
                />
              </div>
            )}
          </Section>
        )}
        <div className="grid content-start gap-6">
          <section className="sheet p-5 sm:p-7">
            <Briefing signals={signals} asOf={fmtDay(new Date(now).toISOString().slice(0, 10))} />
          </section>
          <Section kicker="▸ Capital" title="Months of runway" note={`Cash and investments ÷ monthly burn, with no new funding. Red = under ${RISK_MONTHS} months.`}>
            <RunwayChart rows={rows} />
          </Section>
        </div>
      </div>

      {/* Companies */}
      <Section
        kicker="▸ Balance sheets"
        title="Public companies"
        className="mt-6"
        note={`Burn ${usdCompact(burn)}/yr combined; ${usdCompact(raised)} raised from stock sales in the last year. Line = cash and investments, last 8 quarters. Click a row for fundraising, dilution, awards and filings.`}
      >
        <PublicTable rows={rows} />
      </Section>

      {/* Market pulse */}
      {(uranium || share || generation) && (
        <div className="mt-6 grid gap-6 xl:grid-cols-3">
          {uranium && uLast && (
            <Section kicker="▸ Fuel" title="Uranium spot price" note={`Monthly, US$ per pound U₃O₈, 10 years (IMF via FRED). Latest ${fmtDate(uLast.date)}: $${uLast.val.toFixed(2)}.`}>
              <TrendChart id="uranium" data={uranium.map((p) => ({ x: p.date, label: fmtDate(p.date), val: p.val }))} unit="usdPerLb" height={300} ticks={5} />
            </Section>
          )}
          {generation && genLast && (
            <Section kicker="▸ Output" title="US nuclear generation" note={`Monthly TWh (EIA). ${monthLabel(genLast.month)}: ${genLast.twh.toFixed(1)} TWh, ${(genLast.share * 100).toFixed(1)}% of all US electricity.`}>
              <TrendChart
                id="generation"
                data={generation.points.map((p) => ({ x: p.month, label: monthLabel(p.month), val: p.twh }))}
                unit="twh"
                height={300}
                color="var(--leaf)"
                ticks={5}
                domainZero
              />
            </Section>
          )}
          {share && (
            <Section kicker="▸ Clean power" title="Nuclear share of electricity" note="Percent of each country's electricity, same scale (Our World in Data, from Ember).">
              <ShareChart share={share} />
            </Section>
          )}
        </div>
      )}

      {/* Pipeline + news */}
      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <Section kicker="▸ Licensing" title="NRC pipeline for new reactors" note="Where each project stands with the Nuclear Regulatory Commission. Checked by hand; each row links its source.">
          <Pipeline />
        </Section>
        {news && (
          <Section kicker="▸ Newswire" title="Latest headlines" note="Advanced fission, SMRs, microreactors and fusion, last two weeks (Google News).">
            <News items={news} now={now} />
          </Section>
        )}
      </div>

      <Section kicker="▸ Private" title="Private fission and fusion" className="mt-6" note="Latest sourced stats.">
        <PrivateGrid companies={PRIVATE_COMPANIES} />
      </Section>

      <footer className="mt-10 space-y-3 text-sm text-(--muted)">
        <p>
          Cash and investments include short- and long-term marketable securities. Burn = operating cash outflow + capital spending. Market cap = share price ×
          shares outstanding from the latest filing&apos;s cover page. Federal awards = contracts and grants started since 2019. Briefing lines are fixed rules
          over the numbers on this page, not AI-written. Not investment advice.
        </p>
        <p className="text-xs text-(--faint)">
          Sources:{' '}
          {[
            ['SEC EDGAR', 'https://www.sec.gov/edgar'],
            ['NRC reactor status via FEMA', 'https://gis.fema.gov/arcgis/rest/services/Partner/Nuclear_Plant_Power_Reactor_Status/FeatureServer'],
            ['EIA', 'https://www.eia.gov/opendata/'],
            ['IMF uranium price via FRED', 'https://fred.stlouisfed.org/series/PURANUSDM'],
            ['Our World in Data (CC BY)', 'https://ourworldindata.org/grapher/share-electricity-nuclear'],
            ['USAspending.gov', 'https://www.usaspending.gov'],
            ['Yahoo Finance (unofficial)', 'https://finance.yahoo.com'],
            ['Google News', 'https://news.google.com'],
          ].map(([label, href], i) => (
            <span key={href}>
              {i > 0 && ' · '}
              <a className="underline underline-offset-2 hover:text-(--ink)" href={href} target="_blank" rel="noreferrer">
                {label}
              </a>
            </span>
          ))}
        </p>
        <p>
          Built on{' '}
          <Link className="underline underline-offset-2 hover:text-(--ink)" href="/">
            Filing Analyzer
          </Link>
          .
        </p>
      </footer>
    </main>
  )
}
