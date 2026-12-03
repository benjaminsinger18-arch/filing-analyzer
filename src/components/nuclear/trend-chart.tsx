'use client'

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export type TrendPoint = { x: string; label: string; val: number }

/** Unit presets (functions cannot cross from server to client components). */
const UNITS = {
  percent: { axis: (v: number) => `${Math.round(v)}%`, tip: (v: number) => `${v.toFixed(1)}%` },
  usdPerLb: { axis: (v: number) => `$${Math.round(v)}`, tip: (v: number) => `$${v.toFixed(2)}/lb` },
  twh: { axis: (v: number) => `${Math.round(v)}`, tip: (v: number) => `${v.toFixed(1)} TWh` },
} as const
export type TrendUnit = keyof typeof UNITS

/**
 * One-series area chart in the control-room style: 2px line, soft gradient fill, recessive grid,
 * crosshair + tooltip on hover. Used for uranium price, reactor outages and US nuclear generation.
 */
export function TrendChart({
  id,
  data,
  unit,
  height = 200,
  color = 'var(--accent)',
  ticks = 4,
  domainZero = false,
  yMax,
}: {
  id: string
  data: TrendPoint[]
  unit: TrendUnit
  height?: number
  color?: string
  ticks?: number
  domainZero?: boolean
  /** Fixed top of the y-axis, so small multiples share one scale. */
  yMax?: number
}) {
  if (data.length < 2) return null
  const fmt = UNITS[unit]
  const every = Math.max(1, Math.floor(data.length / ticks))
  const tickXs = data.filter((_, i) => i % every === 0).map((d) => d.x)
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`nk-fill-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(148,214,235,0.08)" />
          <XAxis
            dataKey="x"
            ticks={tickXs}
            tickFormatter={(x) => data.find((d) => d.x === x)?.label ?? x}
            tick={{ fill: 'var(--faint)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            minTickGap={12}
          />
          <YAxis
            tick={{ fill: 'var(--faint)', fontSize: 11 }}
            tickFormatter={fmt.axis}
            axisLine={false}
            tickLine={false}
            width={52}
            domain={yMax != null ? [0, yMax] : domainZero ? [0, 'auto'] : ['auto', 'auto']}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ stroke: 'rgba(56,214,255,0.4)', strokeWidth: 1 }}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as TrendPoint | undefined
              if (!active || !p) return null
              return (
                <div className="tip">
                  <div className="text-xs text-(--muted)">{p.label}</div>
                  <div className="num font-semibold">{fmt.tip(p.val)}</div>
                </div>
              )
            }}
          />
          <Area type="monotone" dataKey="val" stroke={color} strokeWidth={2} fill={`url(#nk-fill-${id})`} dot={false} activeDot={{ r: 4, fill: color, stroke: 'var(--bg)', strokeWidth: 2 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
