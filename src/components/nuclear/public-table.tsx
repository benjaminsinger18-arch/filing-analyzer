'use client'

import { Fragment, useState } from 'react'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { Logo } from './logo'
import { QuarterBars } from './quarter-bars'
import { Sparkline } from './sparkline'
import { fmtDay, pct, RISK_MONTHS, usdCompact, usdM, type PublicRow } from './types'

const FILTERS = ['All', 'Reactors', 'Fuel & parts'] as const
type Filter = (typeof FILTERS)[number]

type SortKey = 'name' | 'liquidity' | 'annualBurn' | 'runwayMonths' | 'marketCap' | 'cashShare' | 'federal' | 'stock'
const COLUMNS: { key: SortKey; label: string; className: string; title?: string }[] = [
  { key: 'name', label: 'Company', className: 'text-left' },
  { key: 'liquidity', label: 'Cash + inv.', className: 'text-right' },
  { key: 'annualBurn', label: 'Burn / yr', className: 'hidden text-right sm:table-cell' },
  { key: 'runwayMonths', label: 'Runway', className: 'text-right' },
  { key: 'marketCap', label: 'Market cap', className: 'hidden text-right lg:table-cell' },
  { key: 'cashShare', label: 'Cash ÷ mkt cap', className: 'hidden text-right lg:table-cell', title: 'How much of the market value is cash and investments' },
  { key: 'federal', label: 'Federal awards', className: 'hidden text-right xl:table-cell', title: 'Contracts and grants started since 2019 (USAspending.gov)' },
  { key: 'stock', label: 'Stock, 1 yr', className: 'hidden text-right 2xl:table-cell', title: 'Share price over the last year, weekly closes (Yahoo Finance)' },
]

const cashShare = (r: PublicRow) => (r.marketCap && r.liquidity != null ? r.liquidity / r.marketCap : null)

/** Sort value: a self-funded company (no runway) sorts as the longest runway; missing values sort last. */
const sortValue = (r: PublicRow, k: SortKey): number | string =>
  k === 'name'
    ? r.name.toLowerCase()
    : k === 'runwayMonths'
      ? (r.runwayMonths ?? Infinity)
      : k === 'cashShare'
        ? (cashShare(r) ?? -Infinity)
        : k === 'federal'
          ? (r.federal?.total ?? 0)
          : k === 'stock'
            ? (r.stock?.change1y ?? -Infinity)
            : (r[k] ?? -Infinity)

const BURN_NOTE: Record<string, string> = {
  ttm: 'Burn covers the last 12 months of filings.',
  annual: 'Burn is the latest fiscal year.',
  annualized: 'Listed recently with no annual report yet, so burn is this year to date scaled to 12 months.',
}

function Detail({ r }: { r: PublicRow }) {
  const stats: [string, string][] = []
  if (r.raised12m) stats.push([usdCompact(r.raised12m), r.raisedMethod === 'ytd' ? 'raised from stock sales this year' : 'raised from stock sales, last 12 months'])
  if (r.shareGrowthYoY != null) stats.push([pct(r.shareGrowthYoY), 'share count, year over year'])
  if (r.revenue) stats.push([usdCompact(r.revenue), 'revenue, last 12 months'])
  if (r.netIncome != null) stats.push([usdCompact(r.netIncome), 'net income, last 12 months'])
  // R&D only when it is a real share of spending: some filers tag a tiny slice as R&D and book the rest as project costs.
  if (r.rnd && r.annualBurn && r.rnd >= 0.05 * Math.abs(r.annualBurn)) stats.push([usdCompact(r.rnd), 'R&D spending, last 12 months'])
  if (r.sbc) stats.push([usdCompact(r.sbc), 'paid in stock to staff, last 12 months'])
  if (r.debt) stats.push([usdCompact(r.debt), 'long-term debt'])
  if (r.marketCap) stats.push([usdCompact(r.marketCap), `market cap${r.priceAsOf ? `, ${fmtDay(r.priceAsOf)}` : ''}`])

  const notes = [r.burnMethod ? BURN_NOTE[r.burnMethod] : null, r.shareNote, r.newlyListed ? 'Listed within the last year, so share growth includes the listing itself.' : null].filter(
    (n): n is string => !!n,
  )
  const edgar = `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${r.cik}&type=10-&dateb=&owner=include&count=40`

  return (
    <div className="grid gap-6 pb-5 pt-1 lg:grid-cols-2 2xl:grid-cols-[1fr_1fr_1fr]">
      <div className="space-y-4">
        {stats.length > 0 && (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
            {stats.map(([v, l]) => (
              <li key={l}>
                <p className="num text-lg font-bold">{v}</p>
                <p className="text-sm text-(--muted)">{l}</p>
              </li>
            ))}
          </ul>
        )}
        {notes.length > 0 && (
          <ul className="space-y-1 text-sm text-(--muted)">
            {notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        )}
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
          <Link className="font-semibold underline underline-offset-2" href={`/?t=${r.ticker}`}>
            Full filing analysis
          </Link>
          <a className="underline underline-offset-2 text-(--muted) hover:text-(--ink)" href={edgar} target="_blank" rel="noreferrer">
            SEC filings
          </a>
          <a className="underline underline-offset-2 text-(--muted) hover:text-(--ink)" href={r.site} target="_blank" rel="noreferrer">
            Website
          </a>
        </p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
        <QuarterBars title="Cash + investments by quarter" points={r.history} />
        <QuarterBars title="Burn by quarter" points={r.burnHistory} tone={r.runwayMonths != null && r.runwayMonths < RISK_MONTHS ? 'pen' : 'bar'} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2 2xl:col-span-1 2xl:grid-cols-1">
        {r.federal && r.federal.count > 0 && (
          <div>
            <h4 className="text-sm text-(--muted)">
              Federal awards since 2019: <span className="num font-semibold text-(--ink)">{usdCompact(r.federal.total)}</span> across {r.federal.count}
            </h4>
            <ul className="mt-2 space-y-2">
              {r.federal.top.slice(0, 3).map((a) => (
                <li key={`${a.start}${a.amount}`} className="text-sm">
                  <span className="num font-semibold">{usdCompact(a.amount)}</span>{' '}
                  <span className="text-(--muted)">
                    {a.kind} · {a.agency.replace('Department of', 'Dept. of')} · {a.start.slice(0, 4)}
                  </span>
                  {a.description && (
                    <p className="line-clamp-1 text-xs text-(--faint)" title={a.description}>
                      {a.url ? (
                        <a className="hover:underline" href={a.url} target="_blank" rel="noreferrer">
                          {a.description.toLowerCase()}
                        </a>
                      ) : (
                        a.description.toLowerCase()
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {r.events.length > 0 && (
          <div>
            <h4 className="text-sm text-(--muted)">Latest 8-K filings</h4>
            <ul className="mt-2 space-y-1.5">
              {r.events.slice(0, 4).map((e) => (
                <li key={e.url} className="flex gap-3 text-sm">
                  <span className="num w-24 shrink-0 text-(--muted)">{fmtDay(e.date)}</span>
                  <a className="hover:underline" href={e.url} target="_blank" rel="noreferrer">
                    {e.items.join(', ')}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export function PublicTable({ rows }: { rows: PublicRow[] }) {
  const [filter, setFilter] = useState<Filter>('All')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'runwayMonths', dir: 1 })
  const [open, setOpen] = useState<string | null>(null)

  const shown = rows
    .filter((r) => filter === 'All' || r.group === filter)
    .sort((a, b) => {
      const x = sortValue(a, sort.key)
      const y = sortValue(b, sort.key)
      return (x < y ? -1 : x > y ? 1 : 0) * sort.dir
    })

  const toggleSort = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === 'name' || key === 'runwayMonths' ? 1 : -1 }))

  return (
    <div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="tab" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      <table className="mt-3 w-full">
        <thead className="text-sm text-(--muted)">
          <tr className="border-b border-(--line)">
            {COLUMNS.map((c) => (
              <th key={c.key} title={c.title} className={`py-2 pl-4 font-medium first:pl-0 ${c.className}`} aria-sort={sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none'}>
                <button type="button" className="sort" onClick={() => toggleSort(c.key)}>
                  {c.label}
                  <span aria-hidden className={sort.key === c.key ? '' : 'invisible'}>
                    {sort.dir === 1 ? '↑' : '↓'}
                  </span>
                </button>
              </th>
            ))}
            <th className="w-8 py-2">
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => {
            const risk = r.runwayMonths != null && r.runwayMonths < RISK_MONTHS
            const isOpen = open === r.ticker
            const est = r.burnMethod === 'annualized'
            return (
              <Fragment key={r.ticker}>
                <tr className={`row ${isOpen ? '' : 'border-b border-(--line)'}`} onClick={() => setOpen(isOpen ? null : r.ticker)}>
                  <td className="py-3 pr-2">
                    <div className="flex items-center gap-3">
                      <Logo name={r.name} site={r.site} />
                      <div className="min-w-0">
                        <div className="font-semibold">{r.name}</div>
                        <div className="truncate text-sm text-(--muted)">
                          {r.ticker} · {r.tech}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="num py-3 text-right">
                    <div>{usdM(r.liquidity)}</div>
                    <Sparkline points={r.history.map((h) => h.val)} />
                  </td>
                  <td className="num hidden py-3 text-right sm:table-cell">
                    {r.annualBurn! > 0 ? (
                      <span title={est ? BURN_NOTE.annualized : undefined}>
                        {usdM(r.annualBurn)}
                        {est && <span className="text-(--faint)">*</span>}
                      </span>
                    ) : (
                      <span className="text-(--pass)">Cash +</span>
                    )}
                  </td>
                  <td className={`num py-3 text-right font-semibold ${risk ? 'text-(--pen)' : ''}`}>
                    {r.runwayMonths != null ? `${Math.round(r.runwayMonths)} mo` : <span className="text-(--pass)">Self-funded</span>}
                  </td>
                  <td className="num hidden py-3 pl-4 text-right lg:table-cell">{r.marketCap ? usdCompact(r.marketCap) : <span className="text-xs text-(--faint)" title="The latest filing gives no current share count, so market cap is not computed">no share count</span>}</td>
                  <td className="num hidden py-3 pl-4 text-right lg:table-cell">{cashShare(r) != null ? `${Math.round(cashShare(r)! * 100)}%` : <span className="text-xs text-(--faint)">needs market cap</span>}</td>
                  <td className="num hidden py-3 pl-4 text-right xl:table-cell">{r.federal?.total ? usdCompact(r.federal.total) : <span className="text-xs text-(--faint)" title="No contracts or grants to this company started since 2019 on USAspending.gov">none found</span>}</td>
                  <td className="num hidden py-3 pl-4 text-right 2xl:table-cell">
                    {r.stock ? (
                      <span className="inline-flex items-center gap-2">
                        <Sparkline points={r.stock.points} />
                        {r.stock.change1y != null && (
                          <span className={r.stock.change1y >= 0 ? 'text-(--pass)' : 'text-(--pen)'}>
                            {r.stock.change1y >= 0 ? '▲' : '▼'} {Math.abs(Math.round(r.stock.change1y * 100))}%
                          </span>
                        )}
                      </span>
                    ) : (
                      <span className="text-xs text-(--faint)">no price data</span>
                    )}
                  </td>
                  <td className="py-3 pl-2 text-right">
                    <button
                      type="button"
                      className="chev"
                      aria-expanded={isOpen}
                      aria-controls={`detail-${r.ticker}`}
                      aria-label={`${isOpen ? 'Hide' : 'Show'} details for ${r.name}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setOpen(isOpen ? null : r.ticker)
                      }}
                    >
                      <ChevronDown size={18} className={isOpen ? 'rotate-180' : ''} />
                    </button>
                  </td>
                </tr>
                {isOpen && (
                  <tr id={`detail-${r.ticker}`} className="border-b border-(--line)">
                    <td colSpan={9}>
                      <Detail r={r} />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
      {shown.some((r) => r.burnMethod === 'annualized') && (
        <p className="mt-3 text-xs text-(--faint)">* Listed recently with no annual report yet: burn is this year to date scaled to 12 months.</p>
      )}
    </div>
  )
}
