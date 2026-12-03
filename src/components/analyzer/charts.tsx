import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/** Bar labels: one decimal, so two labels fit side by side over a pair of bars. */
const shortUsd = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(v)
import { LINE_ITEM_LABELS, type Financials, type Items, type LineItem } from '@/lib/financials'
import { cn } from '@/lib/utils'
import { compactUsd } from './format'

export type ChartTab = 'income' | 'balance' | 'cash'

/** Which direction of change is good for each chart item; 'none' items are not judged. */
const GOOD_WHEN: Partial<Record<LineItem, 'down' | 'none'>> = { liabilities: 'down', debt: 'down', capex: 'none', da: 'none' }

function changeColor(item: LineItem, cur: number, prior: number): string {
  const good = GOOD_WHEN[item]
  if (good === 'none' || cur === prior) return 'var(--accent)'
  return (cur > prior) === (good !== 'down') ? 'var(--up)' : 'var(--down)'
}

export const CHART_ITEMS: Record<ChartTab, { label: string; items: LineItem[] }> = {
  income: { label: 'Income', items: ['revenue', 'grossProfit', 'operatingIncome', 'netIncome'] },
  balance: { label: 'Balance sheet', items: ['assets', 'liabilities', 'equity', 'cash', 'debt'] },
  cash: { label: 'Cash flow', items: ['ocf', 'capex', 'da'] },
}

function chartSources(fin: Financials, tab: ChartTab): { cur: Items; prior: Items; curLabel: string; priorLabel: string } {
  if (tab === 'balance') return { cur: fin.bsCur, prior: fin.bsPrior, curLabel: fin.meta.periodEnd, priorLabel: 'prior year-end' }
  if (tab === 'cash') return { cur: fin.ytd, prior: fin.ytdPrior, curLabel: fin.basis === 'quarter' ? 'YTD' : 'FY', priorLabel: 'prior YTD' }
  return { cur: fin.cur, prior: fin.prior, curLabel: fin.basis === 'quarter' ? 'quarter' : 'FY', priorLabel: fin.basis === 'quarter' ? 'prior-yr quarter' : 'prior FY' }
}

export function FundamentalsChart({ fin, tab }: { fin: Financials; tab: ChartTab }) {
  const src = chartSources(fin, tab)
  const rows = CHART_ITEMS[tab].items
    .filter((i) => src.cur[i] || src.prior[i])
    .map((i) => ({
      item: i,
      name: LINE_ITEM_LABELS[i],
      cur: src.cur[i]?.value ?? 0,
      prior: src.prior[i]?.value ?? 0,
      has: !!src.cur[i],
      hasPrior: !!src.prior[i],
    }))
  if (!rows.length) return null
  return (
    <div className="h-96 shrink-0 px-2 pb-2">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={rows} margin={{ top: 24, right: 12, bottom: 0, left: 4 }} barGap={6}>
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} axisLine={false} tickFormatter={(v) => compactUsd(v).replace('.00', '')} width={64} />
          <Tooltip
            position={{ x: 72, y: 4 }} isAnimationActive={false}
           
            cursor={{ fill: 'var(--panel-2)' }}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null
              const p = payload[0].payload as (typeof rows)[number]
              const chg = p.hasPrior && p.prior !== 0 ? (p.cur - p.prior) / Math.abs(p.prior) : null
              return (
                <div className="rounded-lg border border-(--line) bg-(--panel) px-3 py-2 text-sm text-(--fg) shadow-lg">
                  <p className="font-semibold">{p.name}</p>
                  {p.has ? <p className="num">{src.curLabel}: {compactUsd(p.cur)}</p> : null}
                  {p.hasPrior ? <p className="num text-(--muted)">{src.priorLabel}: {compactUsd(p.prior)}</p> : null}
                  {chg !== null ? <p className="num" style={{ color: changeColor(p.item, p.cur, p.prior) }}>{chg >= 0 ? '+' : ''}{(chg * 100).toFixed(1)}%</p> : null}
                </div>
              )
            }}
          />
          {/* Fixed bar width (not maxBarSize) keeps each prior/current pair side by side and centered in its category on wide screens. */}
          <Bar dataKey="prior" fill="var(--line)" radius={[4, 4, 0, 0]} barSize={44}>
            <LabelList dataKey="prior" position="top" offset={6} formatter={(v: unknown) => (typeof v === 'number' && v !== 0 ? shortUsd(v) : '')} style={{ fontSize: 11, fill: 'var(--muted)' }} className="num" />
          </Bar>
          <Bar dataKey="cur" radius={[4, 4, 0, 0]} barSize={44}>
            <LabelList dataKey="cur" position="top" offset={6} formatter={(v: unknown) => (typeof v === 'number' && v !== 0 ? shortUsd(v) : '')} style={{ fontSize: 11, fill: 'var(--fg)' }} className="num" />
            {rows.map((r) => (
              <Cell key={r.name} fill={changeColor(r.item, r.cur, r.prior)} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

export function StatStrip({ fin }: { fin: Financials }) {
  const src = chartSources(fin, 'income')
  const items = (['revenue', 'operatingIncome', 'netIncome', 'epsDiluted'] as LineItem[]).filter((i) => src.cur[i])
  if (!items.length) return null
  return (
    <div className="grid grid-cols-2 gap-3 p-4 pb-2 xl:grid-cols-4">
      {items.map((i) => {
        const cur = src.cur[i]!.value
        const prior = src.prior[i]?.value
        const chg = prior !== undefined && prior > 0 ? (cur - prior) / prior : null
        return (
          <div key={i} className="rounded-xl border border-(--line) bg-(--panel-2) px-4 py-3">
            <p className="text-sm text-(--muted)">{LINE_ITEM_LABELS[i]}</p>
            <p className="num mt-1 text-xl font-bold">{i === 'epsDiluted' ? `$${cur.toFixed(2)}` : compactUsd(cur)}</p>
            {chg !== null ? <p className={cn('num text-sm font-medium', chg >= 0 ? 'text-(--up)' : 'text-(--down)')}>{chg >= 0 ? '+' : ''}{(chg * 100).toFixed(1)}%</p> : null}
          </div>
        )
      })}
    </div>
  )
}
