/** Semicircle score gauge, 0-100. Green from 60, red under 45, ink in between (same bands as scoreTone). */
export function Gauge({ score, size = 168 }: { score: number; size?: number }) {
  const s = Math.max(0, Math.min(100, score))
  const color = s >= 60 ? 'var(--up)' : s >= 45 ? 'var(--fg)' : 'var(--down)'
  const r = 42
  const len = Math.PI * r
  return (
    <svg viewBox="0 0 100 56" width={size} height={(size * 56) / 100} role="img" aria-label={`Score ${Math.round(s)} out of 100`}>
      <path d="M8 50 A42 42 0 0 1 92 50" fill="none" stroke="var(--line)" strokeWidth="8" strokeLinecap="round" />
      <path
        d="M8 50 A42 42 0 0 1 92 50"
        fill="none"
        stroke={color}
        strokeWidth="8"
        strokeLinecap="round"
        strokeDasharray={len}
        strokeDashoffset={len * (1 - s / 100)}
        className="transition-[stroke-dashoffset] duration-700 ease-out motion-reduce:transition-none"
      />
      <text x="50" y="47" textAnchor="middle" className="num" style={{ fontSize: 22, fontWeight: 700, fill: color }}>{Math.round(s)}</text>
    </svg>
  )
}
