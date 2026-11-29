import type { Metadata } from 'next'
import Link from 'next/link'
import facts from '@/data/nuclear/facts.json'
import { PRIVATE_COMPANIES, type Segment } from '@/data/nuclear/private'
import { snapshot, type Facts } from '@/lib/nuclear'
import '@/components/analyzer/terminal.css'

export const metadata: Metadata = {
  title: 'Advanced Nuclear Tracker',
  description: 'Cash, burn and runway for public advanced-nuclear companies from SEC filings, plus a sourced list of private reactor and fusion startups.',
}

const ROLES: Record<string, string> = {
  OKLO: 'Liquid-metal fast reactors (Aurora) and fuel recycling',
  SMR: 'Light-water small modular reactors (NuScale Power Module)',
  NNE: 'Portable microreactors and fuel',
  LEU: 'Nuclear fuel, including HALEU enrichment',
  BWXT: 'Naval reactors, nuclear components and fuel',
}

const usdM = (v: number | null) => (v == null ? 'n/a' : `$${(v / 1e6).toLocaleString('en-US', { maximumFractionDigits: 0 })}M`)
const fmtDate = (d: string | null) =>
  d ? new Date(`${d}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' }) : 'n/a'

export default function NuclearPage() {
  const data = facts as { fetchedAt: string; companies: Record<string, { name: string; cik: string; facts: Facts }> }
  const rows = Object.entries(data.companies).map(([ticker, c]) => ({ ticker, name: c.name, ...snapshot(c.facts) }))
  const segments: Segment[] = ['Fission', 'Fusion']

  return (
    <main className="terminal dark min-h-svh overflow-auto">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="mb-8">
          <p className="text-xs text-(--muted)">
            <Link className="text-(--accent) underline" href="/">
              Filing Analyzer
            </Link>{' '}
            / Advanced Nuclear Tracker
          </p>
          <h1 className="mt-2 text-2xl font-semibold">Advanced Nuclear Tracker</h1>
          <p className="mt-2 max-w-3xl text-(--muted)">
            Data centers need firm power, and new reactors are racing to supply it. This page tracks how long the public companies can fund that
            race and who is building in private.
          </p>
        </header>

        <section className="mb-10">
          <h2 className="mb-1 text-base font-semibold">Public companies: cash and runway</h2>
          <p className="mb-3 text-xs text-(--muted)">From SEC XBRL filings, fetched {data.fetchedAt}. Trailing twelve months where quarterly data allows.</p>
          <div className="overflow-x-auto rounded-md border border-(--line) bg-(--panel)">
            <table className="w-full text-left">
              <thead className="text-xs text-(--muted)">
                <tr className="border-b border-(--line)">
                  <th className="px-3 py-2 font-medium">Company</th>
                  <th className="px-3 py-2 font-medium">What they do</th>
                  <th className="px-3 py-2 text-right font-medium">Cash + short-term investments</th>
                  <th className="px-3 py-2 text-right font-medium">Revenue (12 mo)</th>
                  <th className="px-3 py-2 text-right font-medium">Annual cash burn</th>
                  <th className="px-3 py-2 text-right font-medium">Runway</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.ticker} className="border-b border-(--line) last:border-0">
                    <td className="px-3 py-2">
                      <Link className="font-medium text-(--accent) underline" href={`/?t=${r.ticker}`} title={`Open ${r.name} in the Filing Analyzer`}>
                        {r.ticker}
                      </Link>
                      <div className="text-xs text-(--muted)">{r.name}</div>
                    </td>
                    <td className="px-3 py-2 text-xs">{ROLES[r.ticker]}</td>
                    <td className="num px-3 py-2 text-right">
                      {usdM(r.liquidity)}
                      <div className="text-xs text-(--muted)">{fmtDate(r.asOf)}</div>
                    </td>
                    <td className="num px-3 py-2 text-right">{usdM(r.revenue)}</td>
                    <td className="num px-3 py-2 text-right">
                      {r.annualBurn == null ? 'n/a' : r.annualBurn > 0 ? usdM(r.annualBurn) : <span className="text-(--up)">Cash positive</span>}
                    </td>
                    <td className="num px-3 py-2 text-right">
                      {r.runwayMonths == null ? (
                        <span className="text-(--muted)">n/a</span>
                      ) : (
                        <span className={r.runwayMonths < 24 ? 'text-(--down)' : undefined}>{Math.round(r.runwayMonths)} mo</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-(--muted)">
            Burn = operating cash outflow plus capital spending. Runway = cash and short-term investments divided by monthly burn, assuming no new
            funding. Under 24 months is highlighted. Click a ticker to see the full filing analysis.
          </p>
        </section>

        {segments.map((seg) => (
          <section key={seg} className="mb-10">
            <h2 className="mb-3 text-base font-semibold">Private {seg.toLowerCase()} companies</h2>
            <div className="overflow-x-auto rounded-md border border-(--line) bg-(--panel)">
              <table className="w-full text-left">
                <thead className="text-xs text-(--muted)">
                  <tr className="border-b border-(--line)">
                    <th className="px-3 py-2 font-medium">Company</th>
                    <th className="px-3 py-2 font-medium">Technology</th>
                    <th className="px-3 py-2 font-medium">HQ</th>
                    <th className="px-3 py-2 font-medium">Latest confirmed milestone</th>
                  </tr>
                </thead>
                <tbody>
                  {PRIVATE_COMPANIES.filter((c) => c.segment === seg).map((c) => (
                    <tr key={c.name} className="border-b border-(--line) last:border-0">
                      <td className="px-3 py-2 font-medium">
                        {c.website ? (
                          <a className="text-(--accent) underline" href={c.website} target="_blank" rel="noreferrer">
                            {c.name}
                          </a>
                        ) : (
                          c.name
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs">{c.tech}</td>
                      <td className="px-3 py-2 text-xs whitespace-nowrap">
                        {c.hq}
                        {c.bayArea && <span className="ml-1 text-(--accent)">· Bay Area</span>}
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {c.highlight ? (
                          <>
                            {c.highlight}{' '}
                            {c.source && (
                              <a className="text-(--accent) underline" href={c.source} target="_blank" rel="noreferrer">
                                source
                              </a>
                            )}
                          </>
                        ) : (
                          <span className="text-(--muted)">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        <footer className="text-xs text-(--muted)">
          <p>
            Public data from SEC EDGAR company facts. Private milestones are hand-checked and linked to their source; blanks mean nothing has been
            confirmed yet. Not investment advice.
          </p>
        </footer>
      </div>
    </main>
  )
}
