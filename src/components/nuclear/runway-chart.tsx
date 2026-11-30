'use client'

import { Bar, BarChart, CartesianGrid, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { RISK_MONTHS, usdM, type PublicRow } from './types'

const CAP = 120

type Datum = { ticker: string; name: string; months: number; shown: number; label: string; liquidity: number | null; burn: number | null }

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Datum }[] }) {
  const d = payload?.[0]?.payload
  if (!active || !d) return null
  return (
    <div className="nk-tip">
      <div className="font-medium">
        {d.ticker} · {d.name}
      </div>
      <div className="num mt-1">Runway: {Math.round(d.months)} months</div>
      <div className="num text-(--muted)">Cash: {usdM(d.liquidity)}</div>
      <div className="num text-(--muted)">Burn: {usdM(d.burn)}/yr</div>
    </div>
  )
}

/** Horizontal bars of runway in months. Companies that generate cash are listed below rather than drawn. */
export function RunwayChart({ rows }: { rows: PublicRow[] }) {
  const data: Datum[] = rows
    .filter((r) => r.runwayMonths != null)
    .sort((a, b) => a.runwayMonths! - b.runwayMonths!)
    .map((r) => {
      const m = r.runwayMonths!
      return {
        ticker: r.ticker,
        name: r.name,
        months: m,
        shown: Math.min(m, CAP),
        label: m > CAP ? `>${CAP} mo` : `${m < RISK_MONTHS ? '▲ ' : ''}${Math.round(m)} mo`,
        liquidity: r.liquidity,
        burn: r.annualBurn,
      }
    })
  const positive = rows.filter((r) => r.annualBurn != null && r.annualBurn <= 0)

  return (
    <div>
      <div style={{ height: data.length * 44 + 40 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 64, bottom: 4, left: 0 }} barCategoryGap={10}>
            <CartesianGrid horizontal={false} stroke="var(--line)" />
            <XAxis
              type="number"
              domain={[0, CAP]}
              ticks={[0, 24, 60, 120]}
              tick={{ fill: 'var(--muted)', fontSize: 11 }}
              axisLine={{ stroke: 'var(--line)' }}
              tickLine={false}
              unit=" mo"
            />
            <YAxis type="category" dataKey="ticker" width={52} tick={{ fill: 'var(--fg)', fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<Tip />} cursor={{ fill: 'var(--panel-2)' }} />
            <ReferenceLine
              x={RISK_MONTHS}
              stroke="var(--nk-risk)"
              strokeDasharray="4 4"
            />
            <Bar dataKey="shown" radius={[0, 4, 4, 0]} maxBarSize={22}>
              {data.map((d) => (
                <Cell key={d.ticker} fill={d.months < RISK_MONTHS ? 'var(--nk-risk)' : 'var(--nk-bar)'} />
              ))}
              <LabelList
                dataKey="label"
                content={(p) => {
                  const { x = 0, y = 0, width = 0, height = 0, value } = p as { x?: number; y?: number; width?: number; height?: number; value?: string }
                  return (
                    <text x={Number(x) + Number(width) + 6} y={Number(y) + Number(height) / 2} dy={4} fill="var(--fg)" fontSize={12} style={{ whiteSpace: 'pre' }}>
                      {value}
                    </text>
                  )
                }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      {positive.length > 0 && (
        <p className="mt-1 text-xs text-(--muted)">
          Cash positive, so no runway limit: {positive.map((r) => r.ticker).join(', ')}. Bars stop at {CAP} months.
        </p>
      )}
    </div>
  )
}
