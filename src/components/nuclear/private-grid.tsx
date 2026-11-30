'use client'

import { useState } from 'react'
import type { PrivateCompany } from '@/data/nuclear/private'

const FILTERS = ['All', 'Fission', 'Fusion', 'Bay Area'] as const
type Filter = (typeof FILTERS)[number]

function matches(c: PrivateCompany, f: Filter) {
  if (f === 'All') return true
  if (f === 'Bay Area') return !!c.bayArea
  return c.segment === f
}

export function PrivateGrid({ companies }: { companies: PrivateCompany[] }) {
  const [filter, setFilter] = useState<Filter>('All')
  const shown = companies.filter((c) => matches(c, filter))

  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Filter private companies">
        {FILTERS.map((f) => (
          <button key={f} type="button" className="nk-chip" aria-pressed={filter === f} onClick={() => setFilter(f)}>
            {f} <span className="num text-(--muted)">{companies.filter((c) => matches(c, f)).length}</span>
          </button>
        ))}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((c) => (
          <article key={c.name} className="nk-card">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-semibold">
                {c.website ? (
                  <a className="hover:underline" href={c.website} target="_blank" rel="noreferrer">
                    {c.name}
                  </a>
                ) : (
                  c.name
                )}
              </h3>
              <span className="nk-tag">{c.segment}</span>
            </div>
            <p className="mt-1 text-xs text-(--muted)">{c.tech}</p>
            <p className="mt-2 text-xs">
              {c.hq}
              {c.bayArea && <span className="nk-tag nk-tag-accent ml-2">Bay Area</span>}
            </p>
            <div className="mt-3 border-t border-(--line) pt-2 text-xs">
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
                <span className="text-(--muted)">No confirmed milestone yet</span>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
