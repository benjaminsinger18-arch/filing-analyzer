/** Tiny cash trend line: one color, end point marked. Purely visual; the number beside it carries the value. */
export function Sparkline({ points, width = 72, height = 22 }: { points: number[]; width?: number; height?: number }) {
  if (points.length < 2) return null
  const min = Math.min(...points)
  const max = Math.max(...points)
  const span = max - min || 1
  const xy = points.map((v, i) => [(i / (points.length - 1)) * (width - 4) + 2, height - 2 - ((v - min) / span) * (height - 4)])
  const [lx, ly] = xy.at(-1)!
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden className="inline-block align-middle">
      <polyline points={xy.map((p) => p.join(',')).join(' ')} fill="none" stroke="var(--bar)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={2.5} fill="var(--ink)" />
    </svg>
  )
}
