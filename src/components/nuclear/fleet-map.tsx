'use client'

import { useMemo, useState } from 'react'
import { MapPin } from 'lucide-react'
import type { FleetGeometry, MapDot } from '@/lib/us-map'
import { MAP_H, MAP_W } from '@/lib/us-map'

/**
 * Status by fill as well as color, every marker the same size (mapcn-style dots, dataviz mark specs):
 * full = solid green, reduced = solid amber, offline = hollow red ring. Each dot wears a 2px ring in the
 * map's surface color so neighbors stay separate. No glow: the map is quiet until you point at a site.
 */
export type Status = 'full' | 'reduced' | 'offline'
export const statusOf = (power: number): Status => (power >= 100 ? 'full' : power > 0 ? 'reduced' : 'offline')
const STATUS: Record<Status, { label: string; color: string }> = {
  full: { label: 'Full power', color: 'var(--good)' },
  reduced: { label: 'Reduced power', color: 'var(--warn)' },
  offline: { label: 'Offline', color: 'var(--crit)' },
}
const ORDER: Status[] = ['full', 'reduced', 'offline']

const R = 5 // 10px dot, every site
const SURFACE = '#0b2029'

/** One marker per plant (its units share a site). Status shows the plant's weakest unit. */
type Site = { key: string; plant: string; x: number; y: number; units: MapDot[]; status: Status }

function sitesOf(dots: MapDot[]): Site[] {
  const by = new Map<string, MapDot[]>()
  for (const d of dots) by.set(d.plant || d.name, [...(by.get(d.plant || d.name) ?? []), d])
  return [...by].map(([plant, units]) => ({
    key: plant,
    plant,
    units,
    status: units.some((u) => u.power === 0) ? 'offline' : units.some((u) => u.power < 100) ? 'reduced' : 'full',
    x: units.reduce((s, u) => s + u.x, 0) / units.length,
    y: units.reduce((s, u) => s + u.y, 0) / units.length,
  }))
}

function Dot({ x, y, status, r = R }: { x: number; y: number; status: Status; r?: number }) {
  const c = STATUS[status].color
  return status === 'offline' ? (
    <circle cx={x} cy={y} r={r - 1} fill={SURFACE} stroke={c} strokeWidth={2.5} />
  ) : (
    <circle cx={x} cy={y} r={r} fill={c} stroke={SURFACE} strokeWidth={2} paintOrder="stroke" />
  )
}

function Card({ s }: { s: Site }) {
  const u0 = s.units[0]
  const mw = s.units.reduce((t, u) => t + (u.mwe ?? 0), 0)
  return (
    <div className="tip w-72 p-3">
      <div className="flex items-start gap-2">
        <MapPin className="mt-0.5 size-4 shrink-0 text-(--accent)" aria-hidden />
        <div className="min-w-0">
          <div className="font-semibold leading-tight">{s.plant.replace(/ Nuclear (Power Plant|NPP|Generating Station)$/i, '')}</div>
          <div className="text-xs text-(--muted)">{u0.location || u0.state}</div>
        </div>
      </div>
      {(u0.operator || mw > 0) && (
        <div className="mt-2 flex justify-between gap-3 border-t border-(--line) pt-2 text-xs text-(--faint)">
          <span className="truncate">{u0.operator}</span>
          {mw > 0 && <span className="num shrink-0">{Math.round(mw).toLocaleString('en-US')} MWe</span>}
        </div>
      )}
      <ul className="mt-2 space-y-1">
        {s.units.map((u) => {
          const st = statusOf(u.power)
          return (
            <li key={u.name} className="flex items-center justify-between gap-3 text-xs">
              <span className="truncate">
                {u.name}
                {u.type && <span className="ml-1 text-(--faint)">{u.type}</span>}
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden>
                  <Dot x={5} y={5} status={st} r={4} />
                </svg>
                <span className="num text-(--ink)">{u.power}%</span>
              </span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function FleetMap({ geo }: { geo: FleetGeometry }) {
  const sites = useMemo(
    () => sitesOf(geo.dots).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status)), // problems draw on top
    [geo.dots],
  )
  const [active, setActive] = useState<Site | null>(null)

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${MAP_W} ${MAP_H}`} className="block h-auto w-full" role="img" aria-label={`Map of ${sites.length} US nuclear plants by current output`}>
        <path d={geo.nation} fill="rgba(56,214,255,0.06)" stroke="rgba(56,214,255,0.32)" strokeWidth={1} />
        <path d={geo.borders} fill="none" stroke="rgba(148,214,235,0.13)" strokeWidth={0.7} />
        {sites.map((s) => {
          const on = active?.key === s.key
          return (
            <g
              key={s.key}
              tabIndex={0}
              role="button"
              aria-label={`${s.plant}, ${s.units[0].location || s.units[0].state}: ${s.units.map((u) => `${u.name} ${u.power}%`).join(', ')}`}
              onMouseEnter={() => setActive(s)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(s)}
              onBlur={() => setActive(null)}
              className="cursor-pointer outline-none"
              style={{ opacity: active && !on ? 0.45 : 1, transition: 'opacity 120ms' }}
            >
              {/* 24px hit target, bigger than the mark. */}
              <circle cx={s.x} cy={s.y} r={12} fill="transparent" />
              {on && <circle cx={s.x} cy={s.y} r={R + 5} fill="none" stroke="var(--ink)" strokeOpacity={0.7} strokeWidth={1.5} />}
              <Dot x={s.x} y={s.y} status={s.status} />
            </g>
          )
        })}
      </svg>
      {active && (
        <div
          className="pointer-events-none absolute z-10"
          style={{
            left: `${(active.x / MAP_W) * 100}%`,
            top: `${(active.y / MAP_H) * 100}%`,
            transform: `translate(${active.x > MAP_W * 0.62 ? 'calc(-100% - 14px)' : '14px'}, ${active.y > MAP_H * 0.6 ? 'calc(-100% + 10px)' : '-10px'})`,
          }}
        >
          <Card s={active} />
        </div>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-(--muted)" aria-label="Legend">
        {ORDER.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden>
              <Dot x={6} y={6} status={k} />
            </svg>
            {STATUS[k].label}
          </li>
        ))}
        <li className="text-(--faint)">One dot per plant; status shows its weakest reactor.</li>
      </ul>
    </div>
  )
}
