import { Bar, BarChart, CartesianGrid, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

/** Bar labels: one decimal, so two labels fit side by side over a pair of bars. */
const shortUsd = (v: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(v)
import { LINE_ITEM_LABELS, type Financials, type Items, type LineItem } from '@/lib/financials'
import { cn } from '@/lib/utils'
import { compactUsd } from './format'
import { usd } from './settings'
import { ArrowDownRight, ArrowUpRight, Briefcase, Coins, DollarSign, Wallet } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'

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

/** Two swatches naming the prior and current bars of the fundamentals chart. */
export function ChartLegend({ fin, tab }: { fin: Financials; tab: ChartTab }) {
  const src = chartSources(fin, tab)
  return (
    <div className="flex items-center gap-3 text-[11px] text-(--muted)">
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-(--line)" aria-hidden />{src.priorLabel}</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[linear-gradient(135deg,var(--up)_50%,var(--down)_50%)]" aria-hidden />{src.curLabel}</span>
    </div>
  )
}

const STAT_ICONS: Partial<Record<LineItem, LucideIcon>> = { revenue: DollarSign, operatingIncome: Briefcase, netIncome: Wallet, epsDiluted: Coins }

export function StatStrip({ fin, numbers = 'short' }: { fin: Financials; numbers?: 'short' | 'full' }) {
  const src = chartSources(fin, 'income')
  const items = (['revenue', 'operatingIncome', 'netIncome', 'epsDiluted'] as LineItem[]).filter((i) => src.cur[i])
  if (!items.length) return null
  return (
    <div className="grid grid-cols-2 gap-3 p-4 pb-2 xl:grid-cols-4">
      {items.map((i) => {
        const cur = src.cur[i]!.value
        const prior = src.prior[i]?.value
        const chg = prior !== undefined && prior > 0 ? (cur - prior) / prior : null
        const Icon = STAT_ICONS[i] ?? DollarSign
        const Arrow = chg !== null && chg >= 0 ? ArrowUpRight : ArrowDownRight
        return (
          <div key={i} className="panel-soft rounded-2xl px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="grid size-7 place-items-center rounded-lg bg-(--accent)/10 text-(--accent)"><Icon className="size-4" aria-hidden /></span>
              <p className="text-sm text-(--muted)">{LINE_ITEM_LABELS[i]}</p>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <p className="num text-xl font-bold">{i === 'epsDiluted' ? `$${cur.toFixed(2)}` : usd(cur, numbers)}</p>
              {chg !== null ? (
                <span className={cn('num inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs font-medium', chg >= 0 ? 'bg-(--up-bg) text-(--up)' : 'bg-(--down-bg) text-(--down)')}>
                  <Arrow className="size-3" aria-hidden />
                  {(Math.abs(chg) * 100).toFixed(1)}%
                  <span className="sr-only">{chg >= 0 ? ' up' : ' down'} vs. {src.priorLabel}</span>
                </span>
              ) : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}
