import { quarterLabel, usdM } from './types'

/**
 * Small quarterly bar chart for the company detail panel. One series, one color; bars below zero
 * (cash coming in) hang under the baseline. Bars are HTML boxes in a fixed-height row, so they keep
 * their size and spacing however wide the panel gets (an SVG viewBox would scale the labels up).
 * Each bar carries its value as a hover title; the first and last quarters are labelled underneath.
 */
export function QuarterBars({ title, points, tone = 'bar' }: { title: string; points: { end: string; val: number }[]; tone?: 'bar' | 'pen' }) {
  if (points.length < 2) return null
  const H = 72
  const max = Math.max(0, ...points.map((p) => p.val))
  const min = Math.min(0, ...points.map((p) => p.val))
  const span = max - min || 1
  const zero = (max / span) * H
  const last = points.at(-1)!

  return (
    <figure className="min-w-0 max-w-md">
      <figcaption className="flex items-baseline justify-between gap-2 text-sm">
        <span className="text-(--muted)">{title}</span>
        <span className="num font-semibold">{usdM(last.val)}</span>
      </figcaption>
      <div
        className="relative mt-2 flex gap-1.5"
        style={{ height: H }}
        role="img"
        aria-label={`${title}, ${points.length} quarters: ${points.map((p) => `${quarterLabel(p.end)} ${usdM(p.val)}`).join(', ')}`}
      >
        <span className="absolute inset-x-0 border-t border-(--line)" style={{ top: zero }} aria-hidden />
        {points.map((p, i) => {
          const h = Math.max((Math.abs(p.val) / span) * H, 1)
          const isLast = i === points.length - 1
          return (
            <span key={p.end} className="relative flex-1" title={`${quarterLabel(p.end)}: ${usdM(p.val)}`}>
              <span
                className="absolute inset-x-0 rounded-[3px]"
                style={{
                  top: p.val >= 0 ? zero - h : zero,
                  height: h,
                  background: isLast ? `var(--${tone === 'pen' ? 'pen' : 'ink'})` : 'var(--bar)',
                  opacity: isLast ? 1 : 0.55,
                }}
              />
            </span>
          )
        })}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-(--faint)">
        <span>{quarterLabel(points[0].end)}</span>
        <span>{quarterLabel(last.end)}</span>
      </div>
    </figure>
  )
}
