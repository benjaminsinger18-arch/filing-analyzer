'use client'

import { useMemo, useState } from 'react'
import type { FleetGeometry, MapDot } from '@/lib/us-map'
import { MAP_H, MAP_W } from '@/lib/us-map'

/** Status is carried by shape and label as well as color: full = solid dot, reduced = ring + dot, offline = hollow ring with a cross. */
export type Status = 'full' | 'reduced' | 'offline'
export const statusOf = (power: number): Status => (power >= 100 ? 'full' : power > 0 ? 'reduced' : 'offline')
const STATUS: Record<Status, { label: string; color: string }> = {
  full: { label: 'Full power', color: 'var(--good)' },
  reduced: { label: 'Reduced power', color: 'var(--warn)' },
  offline: { label: 'Offline', color: 'var(--crit)' },
}

/** Several units share a site; one marker per site keeps the map readable, sized by unit count. */
type Site = { key: string; x: number; y: number; units: MapDot[]; status: Status }

function sitesOf(dots: MapDot[]): Site[] {
  const by = new Map<string, MapDot[]>()
  for (const d of dots) {
    const k = `${Math.round(d.x / 6)}:${Math.round(d.y / 6)}`
    by.set(k, [...(by.get(k) ?? []), d])
  }
  return [...by].map(([key, units]) => {
    const worst = units.some((u) => u.power === 0) ? 'offline' : units.some((u) => u.power < 100) ? 'reduced' : 'full'
    return { key, units, status: worst, x: units.reduce((s, u) => s + u.x, 0) / units.length, y: units.reduce((s, u) => s + u.y, 0) / units.length }
  })
}

function Marker({ s }: { s: Site }) {
  const r = 4 + Math.min(s.units.length, 4) * 1.2
  const c = STATUS[s.status].color
  if (s.status === 'offline') {
    return (
      <g>
        <circle cx={s.x} cy={s.y} r={r} fill="var(--card-solid)" stroke={c} strokeWidth={2} />
        <path d={`M${s.x - r / 2} ${s.y - r / 2}L${s.x + r / 2} ${s.y + r / 2}M${s.x + r / 2} ${s.y - r / 2}L${s.x - r / 2} ${s.y + r / 2}`} stroke={c} strokeWidth={1.6} />
      </g>
    )
  }
  return (
    <g>
      <circle className="halo" cx={s.x} cy={s.y} r={r} fill={c} opacity={0.5} />
      {s.status === 'reduced' && <circle cx={s.x} cy={s.y} r={r + 2.5} fill="none" stroke={c} strokeWidth={1.5} />}
      <circle cx={s.x} cy={s.y} r={r} fill={c} stroke="var(--bg)" strokeWidth={1.5} />
    </g>
  )
}

export function FleetMap({ geo }: { geo: FleetGeometry }) {
  const sites = useMemo(() => sitesOf(geo.dots), [geo.dots])
  const [active, setActive] = useState<Site | null>(null)

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block h-auto w-full" role="img" aria-label={`Map of ${geo.dots.length} US power reactors by current output`}>
        <defs>
          <linearGradient id="nk-land" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="rgba(56,214,255,0.10)" />
            <stop offset="1" stopColor="rgba(74,222,128,0.05)" />
          </linearGradient>
        </defs>
        <path d={geo.nation} fill="url(#nk-land)" stroke="rgba(56,214,255,0.35)" strokeWidth={1} />
        <path d={geo.borders} fill="none" stroke="rgba(148,214,235,0.14)" strokeWidth={0.7} />
        {/* Offline and reduced sites draw last so they sit on top. */}
        {[...sites]
          .sort((a, b) => ['full', 'reduced', 'offline'].indexOf(a.status) - ['full', 'reduced', 'offline'].indexOf(b.status))
          .map((s) => (
            <g
              key={s.key}
              tabIndex={0}
              role="button"
              aria-label={`${s.units[0].plant}, ${s.units[0].state}: ${s.units.map((u) => `${u.name} ${u.power}%`).join(', ')}`}
              onMouseEnter={() => setActive(s)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none"
            >
              {/* Hit target larger than the mark. */}
              <circle cx={s.x} cy={s.y} r={14} fill="transparent" />
              <Marker s={s} />
            </g>
          ))}
      </svg>
      {active && (
        <div
          className="tip pointer-events-none absolute z-10 w-56"
          style={{ left: `${(active.x / MAP_W) * 100}%`, top: `${(active.y / MAP_H) * 100}%`, transform: `translate(${active.x > MAP_W * 0.7 ? '-105%' : '12px'}, -50%)` }}
        >
          <div className="font-semibold">{active.units[0].plant}</div>
          <div className="text-xs text-(--muted)">{active.units[0].state}</div>
          <ul className="mt-1 space-y-0.5">
            {active.units.map((u) => (
              <li key={u.name} className="flex justify-between gap-3 text-xs">
                <span>{u.name}</span>
                <span className="num" style={{ color: STATUS[statusOf(u.power)].color }}>
                  {u.power}% <span className="text-(--muted)">{STATUS[statusOf(u.power)].label.toLowerCase()}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-(--muted)" aria-label="Legend">
        {(Object.keys(STATUS) as Status[]).map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
              <Marker s={{ key: k, x: 8, y: 8, units: [geo.dots[0]], status: k }} />
            </svg>
            {STATUS[k].label}
          </li>
        ))}
      </ul>
    </div>
  )
}
