import { geoAlbersUsa, geoPath } from 'd3-geo'
import { feature, mesh } from 'topojson-client'
import type { GeometryCollection, Topology } from 'topojson-specification'
import states from 'us-atlas/states-albers-10m.json'
import type { Reactor } from './nuclear-live'

/**
 * US outline and reactor positions for the fleet map, computed on the server so the browser only gets
 * SVG path strings. us-atlas ships geometry pre-projected with exactly this projection into a 975x610 box.
 */
export const MAP_W = 975
export const MAP_H = 610
const projection = geoAlbersUsa().scale(1300).translate([487.5, 305])

export type MapDot = Reactor & { x: number; y: number }
export type FleetGeometry = { nation: string; borders: string; dots: MapDot[] }

export function fleetGeometry(reactors: Reactor[]): FleetGeometry {
  const topo = states as unknown as Topology<{ states: GeometryCollection; nation: GeometryCollection }>
  const path = geoPath()
  const nation = path(feature(topo, topo.objects.nation)) ?? ''
  const borders = path(mesh(topo, topo.objects.states, (a, b) => a !== b)) ?? ''
  const dots: MapDot[] = []
  for (const r of reactors) {
    const p = projection([r.lon, r.lat])
    if (p) dots.push({ ...r, x: Math.round(p[0] * 10) / 10, y: Math.round(p[1] * 10) / 10 })
  }
  return { nation, borders, dots }
}
