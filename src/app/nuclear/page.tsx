import type { Metadata } from 'next'
import Link from 'next/link'
import facts from '@/data/nuclear/facts.json'
import { PRIVATE_COMPANIES } from '@/data/nuclear/private'
import { snapshot, type Facts } from '@/lib/nuclear'
import { Kpis } from '@/components/nuclear/kpis'
import { PrivateGrid } from '@/components/nuclear/private-grid'
import { RunwayChart } from '@/components/nuclear/runway-chart'
import { fmtDate, RISK_MONTHS, usdM, type PublicRow } from '@/components/nuclear/types'
import '@/components/analyzer/terminal.css'
import '@/components/nuclear/nuclear.css'

export const metadata: Metadata = {
  title: 'Advanced Nuclear Tracker',
  description: 'Cash, burn and runway for public advanced-nuclear companies from SEC filings, plus a sourced list of private reactor and fusion startups.',
}

const NAMES: Record<string, string> = {
  OKLO: 'Oklo',
  SMR: 'NuScale Power',
  NNE: 'NANO Nuclear Energy',
  LEU: 'Centrus Energy',
  BWXT: 'BWX Technologies',
}

const ROLES: Record<string, string> = {
  OKLO: 'Liquid-metal fast reactors (Aurora) and fuel recycling',
  SMR: 'Light-water small modular reactors (NuScale Power Module)',
  NNE: 'Portable microreactors and fuel',
  LEU: 'Nuclear fuel, including HALEU enrichment',
  BWXT: 'Naval reactors, nuclear components and fuel',
}

function Runway({ months }: { months: number | null }) {
  if (months == null) return <span className="text-(--muted)">n/a</span>
  const risk = months < RISK_MONTHS
  return (
    <>
      <span className={risk ? 'nk-risk-text' : undefined}>
        {risk && <span aria-hidden>▲ </span>}
        {Math.round(months)} mo
      </span>
      <div className="nk-meter" aria-hidden>
        <span style={{ width: `${Math.min(months, 120) / 1.2}%`, background: risk ? 'var(--nk-risk)' : 'var(--nk-bar)' }} />
      </div>
    </>
  )
}

export default function NuclearPage() {
  const data = facts as { fetchedAt: string; companies: Record<string, { name: string; cik: string; facts: Facts }> }
  const rows: PublicRow[] = Object.entries(data.companies).map(([ticker, c]) => ({ ticker, name: NAMES[ticker] ?? c.name, ...snapshot(c.facts) }))
  const bayArea = PRIVATE_COMPANIES.filter((c) => c.bayArea).length

  return (
    <main className="terminal dark min-h-svh overflow-auto">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-6">
          <h1 className="text-3xl font-semibold tracking-tight">Advanced Nuclear Tracker</h1>
          <p className="mt-2 max-w-3xl text-sm text-(--muted)">
            Data centers need power that never turns off, and new reactors are racing to supply it. Who has the cash to finish, and who is
            building in private?
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="nk-badge">Data as of {fmtDate(data.fetchedAt)}</span>
            <span className="nk-badge">Source: SEC EDGAR</span>
            <span className="nk-badge">Private milestones hand-sourced</span>
          </div>
        </header>

        <section className="mb-8" aria-label="Key figures">
          <Kpis rows={rows} privateCount={PRIVATE_COMPANIES.length} bayAreaCount={bayArea} />
        </section>

        <section className="nk-panel mb-8">
          <h2 className="text-base font-semibold">Runway: months of cash at today&apos;s burn</h2>
          <p className="mb-4 text-xs text-(--muted)">
            Cash and short-term investments divided by monthly burn, assuming no new funding. ▲ marks under {RISK_MONTHS} months.
          </p>
          <RunwayChart rows={rows} />
        </section>

        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Public companies</h2>
          <p className="mb-3 text-xs text-(--muted)">Trailing twelve months where quarterly data allows. Click a ticker for the full filing analysis.</p>
          <div className="overflow-hidden rounded-lg border border-(--line) bg-(--panel)">
            <table className="nk-table w-full text-left">
              <thead className="text-xs text-(--muted)">
                <tr className="border-b border-(--line)">
                  <th className="px-3 py-2 font-medium">Company</th>
                  <th className="px-3 py-2 font-medium">What they do</th>
                  <th className="px-3 py-2 text-right font-medium">Cash + short-term inv.</th>
                  <th className="px-3 py-2 text-right font-medium">Revenue (12 mo)</th>
                  <th className="px-3 py-2 text-right font-medium">Annual burn</th>
                  <th className="px-3 py-2 text-right font-medium">Runway</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.ticker} className="border-b border-(--line) last:border-0">
                    <td className="px-3 py-3">
                      <Link className="num font-semibold text-(--accent) hover:underline" href={`/?t=${r.ticker}`} title={`Open ${r.name} in the Filing Analyzer`}>
                        {r.ticker}
                      </Link>
                      <div className="text-xs text-(--muted)">{r.name}</div>
                    </td>
                    <td className="px-3 py-3 text-xs" data-label="What they do">
                      {ROLES[r.ticker]}
                    </td>
                    <td className="num px-3 py-3 text-right" data-label="Cash + short-term investments">
                      {usdM(r.liquidity)}
                      <div className="text-xs text-(--muted)">{fmtDate(r.asOf)}</div>
                    </td>
                    <td className="num px-3 py-3 text-right" data-label="Revenue (12 mo)">
                      {usdM(r.revenue)}
                    </td>
                    <td className="num px-3 py-3 text-right" data-label="Annual burn">
                      {r.annualBurn == null ? <span className="text-(--muted)">n/a</span> : r.annualBurn > 0 ? usdM(r.annualBurn) : <span className="text-(--up)">Cash positive</span>}
                    </td>
                    <td className="num px-3 py-3 text-right" data-label="Runway">
                      <Runway months={r.runwayMonths} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Private fission and fusion companies</h2>
          <p className="mb-3 text-xs text-(--muted)">Every milestone links to its source. Blank means nothing confirmed yet.</p>
          <PrivateGrid companies={PRIVATE_COMPANIES} />
        </section>

        <footer className="border-t border-(--line) pt-4 text-xs text-(--muted)">
          <p>
            Burn = operating cash outflow plus capital spending. Runway assumes no new funding. Public data from SEC EDGAR company facts;
            private milestones are hand-checked. Not investment advice.
          </p>
          <p className="mt-2">
            Built on{' '}
            <Link className="text-(--accent) hover:underline" href="/">
              Filing Analyzer
            </Link>
            , an open-source tool that reads any public company&apos;s SEC filings.
          </p>
        </footer>
      </div>
    </main>
  )
}
