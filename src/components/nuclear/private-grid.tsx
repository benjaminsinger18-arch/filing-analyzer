'use client'

import { useState } from 'react'
import type { PrivateCompany } from '@/data/nuclear/private'
import { Logo } from './logo'

const FILTERS = ['All', 'Fission', 'Fusion', 'Bay Area'] as const
type Filter = (typeof FILTERS)[number]

const matches = (c: PrivateCompany, f: Filter) => (f === 'All' ? true : f === 'Bay Area' ? !!c.bayArea : c.segment === f)

export function PrivateGrid({ companies }: { companies: PrivateCompany[] }) {
  const [filter, setFilter] = useState<Filter>('All')
  const shown = companies.filter((c) => matches(c, filter))

  return (
    <div>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Filter">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="tab" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {shown.map((c) => (
          <article key={c.name} className="card flex flex-col p-4">
            <div className="flex items-center gap-3">
              <Logo name={c.name} site={c.website} />
              <h3 className="min-w-0 flex-1 font-bold">
                {c.website ? (
                  <a className="hover:underline" href={c.website} target="_blank" rel="noreferrer">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </h3>
              <span className="shrink-0 self-start text-xs text-(--muted)">{c.hq}</span>
            </div>
            <p className="text-sm text-(--muted)">{c.tech}</p>
            <ul className="mt-3 flex-1 space-y-1.5">
              {c.stats.map((s) => (
                <li key={s.value + s.label} className="flex items-baseline gap-2 text-sm">
                  <span className="num shrink-0 font-bold">{s.value}</span>
                  <span className="text-(--muted)">{s.label}</span>
                </li>
              ))}
            </ul>
            {c.source && (
              <a className="mt-3 self-start text-xs text-(--faint) underline underline-offset-2 hover:text-(--ink)" href={c.source} target="_blank" rel="noreferrer">
                Source
              </a>
            )}
          </article>
        ))}
      </div>
    </div>
  )
}
