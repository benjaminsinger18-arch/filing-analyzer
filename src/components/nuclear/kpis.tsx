import { RISK_MONTHS, usdCompact, type PublicRow } from './types'

function Tile({ label, value, note, risk }: { label: string; value: string; note: string; risk?: boolean }) {
  return (
    <div className="nk-tile">
      <div className="text-xs text-(--muted)">{label}</div>
      <div className="num mt-1 text-2xl font-semibold">{value}</div>
      <div className={`mt-1 text-xs ${risk ? 'nk-risk-text' : 'text-(--muted)'}`}>
        {risk && <span aria-hidden>▲ </span>}
        {note}
      </div>
    </div>
  )
}

export function Kpis({ rows, privateCount, bayAreaCount }: { rows: PublicRow[]; privateCount: number; bayAreaCount: number }) {
  const liquidity = rows.reduce((s, r) => s + (r.liquidity ?? 0), 0)
  const burners = rows.filter((r) => r.annualBurn != null && r.annualBurn > 0)
  const burn = burners.reduce((s, r) => s + (r.annualBurn ?? 0), 0)
  const shortest = rows.filter((r) => r.runwayMonths != null).sort((a, b) => a.runwayMonths! - b.runwayMonths!)[0]
  const atRisk = shortest != null && shortest.runwayMonths! < RISK_MONTHS

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile label="Public cash + short-term investments" value={usdCompact(liquidity)} note={`Across ${rows.length} public companies`} />
      <Tile label="Combined annual cash burn" value={usdCompact(burn)} note={`${burners.length} companies burning cash`} />
      <Tile
        label="Shortest runway"
        value={shortest ? `${Math.round(shortest.runwayMonths!)} mo` : 'n/a'}
        note={shortest ? `${shortest.ticker}${atRisk ? `, under ${RISK_MONTHS} months` : ''}` : 'No burn data'}
        risk={atRisk}
      />
      <Tile label="Private companies tracked" value={String(privateCount)} note={`${bayAreaCount} in the Bay Area`} />
    </div>
  )
}
