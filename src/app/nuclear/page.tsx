import type { Metadata } from 'next'
import Link from 'next/link'
import facts from '@/data/nuclear/facts.json'
import { PRIVATE_COMPANIES } from '@/data/nuclear/private'
import { PUBLIC_COMPANIES } from '@/data/nuclear/public'
import { snapshot, type Facts } from '@/lib/nuclear'
import { PrivateGrid } from '@/components/nuclear/private-grid'
import { PublicTable } from '@/components/nuclear/public-table'
import { RunwayChart } from '@/components/nuclear/runway-chart'
import { fmtDate, fmtDay, pct, RISK_MONTHS, usdCompact, type Federal, type FilingEvent, type PublicRow } from '@/components/nuclear/types'

export const metadata: Metadata = {
  title: 'Advanced Nuclear Tracker',
  description: 'Cash, runway, fundraising and dilution for public advanced-nuclear companies from SEC filings, plus private reactor and fusion startups.',
}

const daysBetween = (a: string, b: string) => Math.abs(Date.parse(b) - Date.parse(a)) / 86_400_000

export default function NuclearPage() {
  const data = facts as unknown as {
    fetchedAt: string
    companies: Record<
      string,
      {
        name: string
        cik: string
        facts: Facts
        shares: { val: number; asOf: string } | null
        price: { val: number; asOf: string } | null
        federal: Federal | null
        events: FilingEvent[]
      }
    >
  }
  // Only companies with complete cash and burn data are shown, so the page never prints a blank.
  const rows: PublicRow[] = Object.entries(data.companies)
    .filter(([ticker]) => PUBLIC_COMPANIES[ticker])
    .map(([ticker, c]) => {
      const snap = snapshot(c.facts)
      // Cover-page share counts can go stale (a filer stops tagging them); only use one from within ~6 months of the balance sheet.
      const shares = c.shares && snap.asOf && daysBetween(c.shares.asOf, snap.asOf) <= 200 ? c.shares : null
      return {
      ticker,
      cik: c.cik,
      ...PUBLIC_COMPANIES[ticker],
      ...snap,
      marketCap: shares && c.price ? shares.val * c.price.val : null,
      priceAsOf: c.price?.asOf ?? null,
      federal: c.federal,
      events: c.events ?? [],
      }
    })
    .filter((r) => r.liquidity != null && r.annualBurn != null)

  const cash = rows.reduce((s, r) => s + (r.liquidity ?? 0), 0)
  const burn = rows.reduce((s, r) => s + Math.max(r.annualBurn!, 0), 0)
  const raised = rows.reduce((s, r) => s + (r.raised12m ?? 0), 0)
  const byRunway = rows.filter((r) => r.runwayMonths != null).sort((a, b) => a.runwayMonths! - b.runwayMonths!)
  const shortest = byRunway[0]
  const atRisk = byRunway.filter((r) => r.runwayMonths! < RISK_MONTHS)
  const topRaiser = rows.filter((r) => r.raised12m).sort((a, b) => b.raised12m! - a.raised12m!)[0]
  // Share growth from listing or class conversions is not dilution from new stock sales, so those are left out.
  const topDilution = rows
    .filter((r) => r.shareGrowthYoY != null && !r.shareNote && !r.newlyListed)
    .sort((a, b) => b.shareGrowthYoY! - a.shareGrowthYoY!)[0]
  const federal = rows.reduce((s, r) => s + (r.federal?.total ?? 0), 0)
  const topFederal = rows.filter((r) => r.federal?.total).sort((a, b) => b.federal!.total - a.federal!.total)[0]
  const priceAsOf = rows.map((r) => r.priceAsOf).filter((d): d is string => !!d).sort().at(-1) ?? null
  const latest = rows.map((r) => r.asOf).filter((d): d is string => !!d).sort().at(-1) ?? null

  const stats: [string, string][] = [
    [usdCompact(cash), 'Cash and investments'],
    [`${usdCompact(burn)}/yr`, 'Combined burn'],
    [usdCompact(raised), 'Raised from stock sales, last 12 months'],
    [usdCompact(federal), 'Federal awards since 2019'],
  ]

  const insights: [string, string][] = []
  if (shortest)
    insights.push([
      `${Math.round(shortest.runwayMonths!)} months`,
      `of cash left at ${shortest.name}'s current burn, the shortest of the ${rows.length}.${atRisk.length > 1 ? ` ${atRisk.length} are under ${RISK_MONTHS} months.` : ''}`,
    ])
  if (topRaiser) insights.push([usdCompact(topRaiser.raised12m!), `raised by ${topRaiser.name} from stock sales in the last 12 months, the most in the group.`])
  if (topFederal)
    insights.push([usdCompact(topFederal.federal!.total), `in federal contracts and grants to ${topFederal.name} since 2019, the most of any company here.`])
  if (topDilution && topDilution.shareGrowthYoY! > 0.05)
    insights.push([pct(topDilution.shareGrowthYoY!), `growth in ${topDilution.name}'s share count in a year. New money comes from new shares.`])

  return (
    <main className="w-full px-4 pb-24 pt-10 sm:px-8 sm:pt-14 2xl:px-12">
      <header className="space-y-5">
        <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Who can afford
          <br />
          to build the reactors?
        </h1>
        <p className="max-w-xl text-lg text-(--muted)">
          Cash, burn and runway for {rows.length} public nuclear companies, straight from SEC filings.
        </p>
        <dl className="grid grid-cols-2 gap-x-8 gap-y-4 pt-2 lg:grid-cols-4">
          {stats.map(([v, l]) => (
            <div key={l}>
              <dt className="num text-2xl font-bold sm:text-3xl">{v}</dt>
              <dd className="text-sm text-(--muted)">{l}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-(--faint)">
          Filings through {fmtDate(latest)}
          {priceAsOf ? ` · prices ${fmtDay(priceAsOf)}` : ''} · data refreshed {fmtDay(data.fetchedAt)}
        </p>
      </header>

      <div className="mt-10 grid gap-6 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      {insights.length > 0 && (
        <section className="sheet p-5 sm:p-8">
          <h2 className="text-xl font-bold">What stands out</h2>
          <ul className="mt-4 grid gap-5 sm:grid-cols-2">
            {insights.map(([v, t]) => (
              <li key={t} className="border-l-2 border-(--ink) pl-3">
                <p className="num text-2xl font-bold">{v}</p>
                <p className="text-sm text-(--muted)">{t}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="sheet p-5 sm:p-8">
        <h2 className="text-xl font-bold">Months of runway</h2>
        <p className="mb-5 text-sm text-(--muted)">Cash and investments ÷ monthly burn, with no new funding. Red = under {RISK_MONTHS} months.</p>
        <RunwayChart rows={rows} />
      </section>
      </div>

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Public companies</h2>
        <p className="mb-4 text-sm text-(--muted)">Line = cash and investments, last 8 quarters. Click a row for fundraising, dilution and quarterly trends.</p>
        <PublicTable rows={rows} />
      </section>

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Private fission and fusion</h2>
        <p className="mb-4 text-sm text-(--muted)">Latest sourced stats.</p>
        <PrivateGrid companies={PRIVATE_COMPANIES} />
      </section>

      <footer className="mt-10 space-y-1 text-sm text-(--muted)">
        <p>
          Cash and investments include short- and long-term marketable securities. Burn = operating cash outflow + capital spending. Market cap = latest
          share price (Yahoo Finance) × shares outstanding from the latest filing&apos;s cover page. Federal awards = contracts and grants started since 2019,
          from USAspending.gov. Private milestones checked by hand. Not investment advice.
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
