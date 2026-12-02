import type { Metadata } from 'next'
import Link from 'next/link'
import facts from '@/data/nuclear/facts.json'
import { PRIVATE_COMPANIES } from '@/data/nuclear/private'
import { snapshot, type Facts } from '@/lib/nuclear'
import { PrivateGrid } from '@/components/nuclear/private-grid'
import { Logo } from '@/components/nuclear/logo'
import { RunwayChart } from '@/components/nuclear/runway-chart'
import { Sparkline } from '@/components/nuclear/sparkline'
import { fmtDate, RISK_MONTHS, usdCompact, usdM, type PublicRow } from '@/components/nuclear/types'

export const metadata: Metadata = {
  title: 'Advanced Nuclear Tracker',
  description: 'Cash, runway, fundraising and dilution for public advanced-nuclear companies from SEC filings, plus private reactor and fusion startups.',
}

const SITES: Record<string, string> = {
  OKLO: 'https://www.oklo.com',
  SMR: 'https://www.nuscalepower.com',
  NNE: 'https://nanonuclearenergy.com',
  LEU: 'https://www.centrusenergy.com',
  BWXT: 'https://www.bwxt.com',
}

const NAMES: Record<string, string> = {
  OKLO: 'Oklo',
  SMR: 'NuScale Power',
  NNE: 'NANO Nuclear',
  LEU: 'Centrus Energy',
  BWXT: 'BWX Technologies',
}

/** Share counts that move for structural reasons, not new stock sales. Footnoted and left out of the insights. */
const SHARE_NOTE: Record<string, string> = {
  SMR: 'NuScale reports Class A shares only, so Class B shares converting to Class A show up as growth.',
}

const pct = (v: number) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}%`

export default function NuclearPage() {
  const data = facts as { fetchedAt: string; companies: Record<string, { name: string; cik: string; facts: Facts }> }
  const rows: PublicRow[] = Object.entries(data.companies).map(([ticker, c]) => ({ ticker, name: NAMES[ticker] ?? c.name, ...snapshot(c.facts) }))

  const cash = rows.reduce((s, r) => s + (r.liquidity ?? 0), 0)
  const raised = rows.reduce((s, r) => s + (r.raised12m ?? 0), 0)
  const byRunway = rows.filter((r) => r.runwayMonths != null).sort((a, b) => a.runwayMonths! - b.runwayMonths!)
  const shortest = byRunway[0]
  const topRaiser = rows.filter((r) => r.raised12m).sort((a, b) => b.raised12m! - a.raised12m!)[0]
  const topDilution = rows.filter((r) => r.shareGrowthYoY != null && !SHARE_NOTE[r.ticker]).sort((a, b) => b.shareGrowthYoY! - a.shareGrowthYoY!)[0]
  const latest = rows.map((r) => r.asOf).filter((d): d is string => !!d).sort().at(-1) ?? null

  const stats: [string, string][] = [
    [usdCompact(cash), 'Cash and investments'],
    [usdCompact(raised), 'Raised from stock, last 12 mo'],
    [shortest ? `${Math.round(shortest.runwayMonths!)} mo` : 'n/a', shortest ? `Shortest runway (${shortest.ticker})` : 'Shortest runway'],
  ]

  const insights: [string, string][] = []
  if (shortest) insights.push([`${Math.round(shortest.runwayMonths!)} months`, `of cash left at ${shortest.name}'s current burn, the shortest in the group.`])
  if (topRaiser) insights.push([usdCompact(topRaiser.raised12m!), `raised by ${topRaiser.name} from stock sales in 12 months, the most of any company here.`])
  if (topDilution && topDilution.shareGrowthYoY! > 0.05)
    insights.push([pct(topDilution.shareGrowthYoY!), `growth in ${topDilution.name}'s share count in a year. New money comes from new shares.`])

  return (
    <main className="mx-auto max-w-4xl px-4 pb-24 pt-12 sm:px-6 sm:pt-20">
      <header className="space-y-5">
        <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Who can afford
          <br />
          to build the reactors?
        </h1>
        <p className="max-w-xl text-lg text-(--muted)">Cash, runway and fundraising for public nuclear companies, straight from SEC filings.</p>
        <dl className="grid grid-cols-3 gap-4 pt-2">
          {stats.map(([v, l]) => (
            <div key={l}>
              <dt className="num text-2xl font-bold sm:text-3xl">{v}</dt>
              <dd className="text-sm text-(--muted)">{l}</dd>
            </div>
          ))}
        </dl>
      </header>

      {insights.length > 0 && (
        <section className="sheet mt-12 p-5 sm:p-8">
          <h2 className="text-xl font-bold">What stands out</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {insights.map(([v, t]) => (
              <li key={t} className="border-l-2 border-(--ink) pl-3">
                <p className="num text-2xl font-bold">{v}</p>
                <p className="text-sm text-(--muted)">{t}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Months of runway</h2>
        <p className="mb-5 text-sm text-(--muted)">Cash and investments ÷ monthly burn, with no new funding. Red = under {RISK_MONTHS} months.</p>
        <RunwayChart rows={rows} />
      </section>

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Public companies</h2>
        <p className="mb-2 text-sm text-(--muted)">Latest filings, {fmtDate(latest)}. Trend line = cash and investments over the last 8 quarters.</p>
        <table className="w-full text-left">
          <thead className="text-sm text-(--muted)">
            <tr className="border-b border-(--line)">
              <th className="py-2 font-medium">Company</th>
              <th className="py-2 text-right font-medium">Cash + inv.</th>
              <th className="py-2 text-right font-medium">Burn / yr</th>
              <th className="py-2 text-right font-medium">Runway</th>
              <th className="hidden py-2 text-right font-medium sm:table-cell">Raised, 12 mo</th>
              <th className="hidden py-2 text-right font-medium sm:table-cell">Shares, YoY</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const risk = r.runwayMonths != null && r.runwayMonths < RISK_MONTHS
              return (
                <tr key={r.ticker} className="border-b border-(--line) last:border-0">
                  <td className="py-3 pr-2">
                    <div className="flex items-center gap-3">
                      <Logo name={r.name} site={SITES[r.ticker]} />
                      <div>
                        <Link className="font-semibold hover:underline" href={`/?t=${r.ticker}`} title={`Full filing analysis for ${r.name}`}>
                          {r.name}
                        </Link>
                        <div className="text-sm text-(--muted)">{r.ticker}</div>
                      </div>
                    </div>
                  </td>
                  <td className="num py-3 text-right">
                    <div>{usdM(r.liquidity)}</div>
                    <Sparkline points={r.history.map((h) => h.val)} />
                  </td>
                  <td className="num py-3 text-right">
                    {r.annualBurn == null ? <span className="text-(--faint)">n/a</span> : r.annualBurn > 0 ? usdM(r.annualBurn) : <span className="text-(--pass)">Cash +</span>}
                  </td>
                  <td className={`num py-3 text-right font-semibold ${risk ? 'text-(--pen)' : ''}`}>
                    {r.runwayMonths == null ? <span className="font-normal text-(--faint)">n/a</span> : `${Math.round(r.runwayMonths)} mo`}
                  </td>
                  <td className="num hidden py-3 text-right sm:table-cell">{r.raised12m ? usdM(r.raised12m) : <span className="text-(--faint)">—</span>}</td>
                  <td className="num hidden py-3 text-right sm:table-cell">
                    {r.shareGrowthYoY == null ? (
                      <span className="text-(--faint)">n/a</span>
                    ) : (
                      <>
                        {pct(r.shareGrowthYoY)}
                        {SHARE_NOTE[r.ticker] && <sup className="text-(--muted)">*</sup>}
                      </>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        <div className="mt-3 space-y-1 text-xs text-(--muted)">
          <p>Raised = cash from selling stock, trailing 12 months. — = none reported as a standard line. Shares = weighted-average basic shares vs. a year ago.</p>
          {Object.entries(SHARE_NOTE).map(([t, n]) => (
            <p key={t}>* {n}</p>
          ))}
        </div>
      </section>

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Private fission and fusion</h2>
        <p className="mb-4 text-sm text-(--muted)">Latest sourced stats.</p>
        <PrivateGrid companies={PRIVATE_COMPANIES} />
      </section>

      <footer className="mt-10 space-y-1 text-sm text-(--muted)">
        <p>Cash and investments include short- and long-term marketable securities. Burn = operating cash outflow + capital spending. Private milestones checked by hand. Not investment advice.</p>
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
