import type { Headline } from '@/lib/nuclear-live'

/** Relative time against the page's render time (the page is regenerated hourly). */
function ago(iso: string, now: number): string {
  if (!iso) return ''
  const h = Math.max(0, Math.round((now - Date.parse(iso)) / 3_600_000))
  if (h < 1) return 'just now'
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  return `${d}d ago`
}

/** Headlines only: title, outlet and time, linking out. No article text is copied. */
export function News({ items, now }: { items: Headline[]; now: number }) {
  return (
    <ol className="grid gap-x-8 sm:grid-cols-2">
      {items.map((h, i) => (
        <li key={h.link} className="flex gap-3 border-b border-(--line) py-3">
          <span className="num pt-0.5 text-xs text-(--accent)">{String(i + 1).padStart(2, '0')}</span>
          <div className="min-w-0">
            <a className="font-medium leading-snug hover:text-(--accent)" href={h.link} target="_blank" rel="noreferrer">
              {h.title}
            </a>
            <div className="mt-0.5 text-xs text-(--faint)">
              {h.source}
              {h.date ? ` · ${ago(h.date, now)}` : ''}
            </div>
          </div>
        </li>
      ))}
    </ol>
  )
}
