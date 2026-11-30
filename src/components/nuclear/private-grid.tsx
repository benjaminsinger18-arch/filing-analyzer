'use client'

import { useState } from 'react'
import type { PrivateCompany } from '@/data/nuclear/private'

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
      <ul className="mt-4 divide-y divide-(--line)">
        {shown.map((c) => (
          <li key={c.name} className="py-4">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">
                {c.website ? (
                  <a className="hover:underline" href={c.website} target="_blank" rel="noreferrer">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </span>
              <span className="shrink-0 text-sm text-(--muted)">{c.hq}</span>
            </div>
            <p className="text-sm text-(--muted)">{c.tech}</p>
            {c.highlight && (
              <p className="mt-1 text-sm">
                {c.highlight}
                {c.source && (
                  <>
                    {' '}
                    <a className="text-(--muted) underline underline-offset-2 hover:text-(--ink)" href={c.source} target="_blank" rel="noreferrer">
                      Source
                    </a>
                  </>
                )}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
