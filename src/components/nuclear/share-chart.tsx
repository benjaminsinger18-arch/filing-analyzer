import type { Share } from '@/lib/nuclear-live'
import { TrendChart } from './trend-chart'

/** Small multiples, one per country, same y-scale from 0 so shares compare honestly. One series each: no legend needed. */
export function ShareChart({ share }: { share: Share }) {
  const entries = Object.entries(share).filter(([, pts]) => pts.length > 1)
  // Shared scale, rounded up to the next 10%.
  const yMax = Math.ceil(Math.max(...entries.flatMap(([, pts]) => pts.map((p) => p.val))) / 10) * 10
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {entries.map(([name, pts]) => {
        const last = pts.at(-1)!
        return (
          <figure key={name} className="card p-3">
            <figcaption className="flex items-baseline justify-between text-sm">
              <span className="text-(--muted)">{name}</span>
              <span className="num font-semibold">
                {last.val.toFixed(1)}% <span className="text-xs font-normal text-(--faint)">{last.year}</span>
              </span>
            </figcaption>
            <TrendChart
              id={`share-${name.replace(/\W/g, '')}`}
              data={pts.map((p) => ({ x: String(p.year), label: String(p.year), val: p.val }))}
              unit="percent"
              height={110}
              ticks={3}
              color="var(--leaf)"
              yMax={yMax}
            />
          </figure>
        )
      })}
    </div>
  )
}
