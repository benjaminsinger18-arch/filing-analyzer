import type { Metadata } from 'next'
import Link from 'next/link'
import facts from '@/data/nuclear/facts.json'
import { PRIVATE_COMPANIES } from '@/data/nuclear/private'
import { snapshot, type Facts } from '@/lib/nuclear'
import { PrivateGrid } from '@/components/nuclear/private-grid'
import { Logo } from '@/components/nuclear/logo'
import { RunwayChart } from '@/components/nuclear/runway-chart'
import { fmtDate, RISK_MONTHS, usdCompact, usdM, type PublicRow } from '@/components/nuclear/types'

export const metadata: Metadata = {
  title: 'Advanced Nuclear Tracker',
  description: 'Cash, burn and runway for public advanced-nuclear companies from SEC filings, plus private reactor and fusion startups.',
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

export default function NuclearPage() {
  const data = facts as { fetchedAt: string; companies: Record<string, { name: string; cik: string; facts: Facts }> }
  const rows: PublicRow[] = Object.entries(data.companies).map(([ticker, c]) => ({ ticker, name: NAMES[ticker] ?? c.name, ...snapshot(c.facts) }))

  const cash = rows.reduce((s, r) => s + (r.liquidity ?? 0), 0)
  const burn = rows.reduce((s, r) => s + Math.max(r.annualBurn ?? 0, 0), 0)
  const shortest = rows.filter((r) => r.runwayMonths != null).sort((a, b) => a.runwayMonths! - b.runwayMonths!)[0]
  const latest = rows.map((r) => r.asOf).filter((d): d is string => !!d).sort().at(-1) ?? null

  const stats: [string, string][] = [
    [usdCompact(cash), 'Cash on hand'],
    [`${usdCompact(burn)}/yr`, 'Combined burn'],
    [shortest ? `${Math.round(shortest.runwayMonths!)} mo` : 'n/a', shortest ? `Shortest runway (${shortest.ticker})` : 'Shortest runway'],
  ]

  return (
    <main className="mx-auto max-w-3xl px-4 pb-24 pt-12 sm:px-6 sm:pt-20">
      <header className="space-y-5">
        <h1 className="text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
          Who can afford
          <br />
          to build the reactors?
        </h1>
        <p className="max-w-xl text-lg text-(--muted)">Cash and runway for public nuclear companies, from SEC filings.</p>
        <dl className="grid grid-cols-3 gap-4 pt-2">
          {stats.map(([v, l]) => (
            <div key={l}>
              <dt className="num text-2xl font-bold sm:text-3xl">{v}</dt>
              <dd className="text-sm text-(--muted)">{l}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section className="sheet mt-12 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Months of runway</h2>
        <p className="mb-5 text-sm text-(--muted)">Cash ÷ monthly burn. No new funding. Red = under {RISK_MONTHS} months.</p>
        <RunwayChart rows={rows} />
      </section>

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Public companies</h2>
        <p className="mb-2 text-sm text-(--muted)">Latest filings, {fmtDate(latest)}.</p>
        <table className="w-full text-left">
          <thead className="text-sm text-(--muted)">
            <tr className="border-b border-(--line)">
              <th className="py-2 font-medium">Company</th>
              <th className="py-2 text-right font-medium">Cash</th>
              <th className="py-2 text-right font-medium">Burn / yr</th>
              <th className="py-2 text-right font-medium">Runway</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const risk = r.runwayMonths != null && r.runwayMonths < RISK_MONTHS
              return (
                <tr key={r.ticker} className="border-b border-(--line) last:border-0">
                  <td className="py-3">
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
                  <td className="num py-3 text-right">{usdM(r.liquidity)}</td>
                  <td className="num py-3 text-right">
                    {r.annualBurn == null ? <span className="text-(--faint)">n/a</span> : r.annualBurn > 0 ? usdM(r.annualBurn) : <span className="text-(--pass)">Cash +</span>}
                  </td>
                  <td className={`num py-3 text-right font-semibold ${risk ? 'text-(--pen)' : ''}`}>
                    {r.runwayMonths == null ? <span className="font-normal text-(--faint)">n/a</span> : `${Math.round(r.runwayMonths)} mo`}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>

      <section className="sheet mt-6 p-5 sm:p-8">
        <h2 className="text-xl font-bold">Private fission and fusion</h2>
        <p className="mb-4 text-sm text-(--muted)">Latest sourced stats.</p>
        <PrivateGrid companies={PRIVATE_COMPANIES} />
      </section>

      <footer className="mt-10 space-y-1 text-sm text-(--muted)">
        <p>Burn = operating cash outflow + capital spending. Private milestones checked by hand. Not investment advice.</p>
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
