'use client'

import { Bar, BarChart, Cell, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { RISK_MONTHS, usdM, type PublicRow } from './types'

const CAP = 120

type Datum = { ticker: string; name: string; months: number; shown: number; label: string; liquidity: number | null; burn: number | null; estimated: boolean }

function Tip({ active, payload }: { active?: boolean; payload?: { payload: Datum }[] }) {
  const d = payload?.[0]?.payload
  if (!active || !d) return null
  return (
    <div className="tip">
      <div className="font-semibold">{d.name}</div>
      <div className="num">{Math.round(d.months)} months of runway</div>
      <div className="num text-(--muted)">
        {usdM(d.liquidity)} cash · {usdM(d.burn)}/yr burn{d.estimated ? ' (annualized)' : ''}
      </div>
    </div>
  )
}

/** Runway in months, one bar per company. Bars under 24 months are red. */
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
        label: m > CAP ? `${CAP}+ mo` : `${Math.round(m)} mo`,
        liquidity: r.liquidity,
        burn: r.annualBurn,
        estimated: r.burnMethod === 'annualized',
      }
    })

  return (
    <div style={{ height: data.length * 40 + 28 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 64, bottom: 0, left: 0 }} barCategoryGap={8}>
          <XAxis type="number" domain={[0, CAP]} ticks={[0, 24, 60, 120]} tick={{ fill: 'var(--faint)', fontSize: 12 }} axisLine={false} tickLine={false} />
          <YAxis type="category" dataKey="ticker" width={48} tick={{ fill: 'var(--ink)', fontSize: 13, fontWeight: 600 }} axisLine={false} tickLine={false} />
          <Tooltip content={<Tip />} cursor={{ fill: 'var(--bg)' }} />
          <ReferenceLine x={RISK_MONTHS} stroke="var(--pen)" strokeDasharray="3 3" />
          <Bar dataKey="shown" radius={[0, 4, 4, 0]} maxBarSize={20}>
            {data.map((d) => (
              <Cell key={d.ticker} fill={d.months < RISK_MONTHS ? 'var(--pen)' : 'var(--bar)'} />
            ))}
            <LabelList
              dataKey="label"
              content={(p) => {
                const { x = 0, y = 0, width = 0, height = 0, value } = p as { x?: number; y?: number; width?: number; height?: number; value?: string }
                return (
                  <text x={Number(x) + Number(width) + 6} y={Number(y) + Number(height) / 2} dy={4} fill="var(--ink)" fontSize={13} className="num">
                    {value}
                  </text>
                )
              }}
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
