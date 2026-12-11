'use client'

import { AlertTriangle, ArrowDown, ArrowUp, Banknote, Building2, Clock, Gauge as GaugeIcon, Info, Landmark, Percent, Rocket, Scale, ShieldCheck, Sprout, TrendingDown, TrendingUp, Wallet, type LucideIcon } from 'lucide-react'
import type { Potential } from '@/modules/potential'
import type { RatingResult } from '@/modules/types'
import { cn } from '@/lib/utils'
import { scoreDepth, scoreTone, tierTone } from './format'
import { Gauge } from './gauge'
import { Chip, Panel, Tip } from './ui'

const CATEGORY_ICON: Record<string, LucideIcon> = {
  profitability: Percent,
  balance: Scale,
  cash: Banknote,
  growth: TrendingUp,
  quality: ShieldCheck,
  industry: Building2,
  efficiency: GaugeIcon,
  capital: Landmark,
  credit: Wallet,
}

const TAG_ICON: Record<string, LucideIcon> = { growth: Rocket, margin: Percent, fcf: Banknote, losses: TrendingUp, runway: Clock, slow: TrendingDown }

type Cat = RatingResult['categories'][number]

export function RatingCard({ rating, summary, potential, showGrowth }: { rating: RatingResult; summary: { best: Cat; worst: Cat } | null; potential: Potential | null; showGrowth: boolean }) {
  const info = [`${rating.used}/${rating.total} categories scored`, rating.note, rating.providerInputs > 0 ? `${rating.providerInputs} input${rating.providerInputs > 1 ? 's' : ''} from Finnhub` : null].filter(Boolean).join(' · ')
  return (
    <Panel
      id="rating"
      title="Rating"
      icon={GaugeIcon}
      className="shrink-0"
      right={
        <Tip content={info}>
          <button type="button" aria-label="About this rating" className="text-(--muted) hover:text-(--fg)"><Info className="size-4" /></button>
        </Tip>
      }
    >
      <div className="flex flex-col gap-3 p-(--pad)">
        <div className="flex flex-col items-center gap-1">
          <Gauge score={rating.composite ?? 0} />
          <Chip className={cn('text-sm', tierTone[rating.tier])}>{rating.tier}</Chip>
        </div>
        {summary ? (
          <div className="flex flex-wrap justify-center gap-1.5">
            <Chip className="bg-(--up-bg) text-(--up)"><ArrowUp aria-label="Strongest" />{summary.best.label}</Chip>
            <Chip className="bg-(--down-bg) text-(--down)"><ArrowDown aria-label="Weakest" />{summary.worst.label}</Chip>
          </div>
        ) : null}
        {showGrowth && potential ? <GrowthRead p={potential} /> : null}
        <div className="flex flex-col gap-1">
          {rating.categories.filter((c) => c.score !== null).map((c) => {
            const Icon = CATEGORY_ICON[c.id] ?? GaugeIcon
            return (
              <Tip key={c.id} content={c.basis.length ? c.basis.join(' · ') : null}>
                <div tabIndex={0} className="relative flex items-center gap-2 overflow-hidden rounded-lg px-2 py-(--row)">
                  <span className="absolute inset-y-0 left-0 rounded-lg" style={{ width: `${c.score ?? 0}%`, background: scoreDepth(c.score as number) }} />
                  <Icon className="relative size-3.5 text-(--muted)" aria-hidden />
                  <span className="relative flex-1 text-xs">{c.label}</span>
                  <span className={cn('num relative text-xs font-semibold', scoreTone(c.score))}>{Math.round(c.score as number)}</span>
                </div>
              </Tip>
            )
          })}
        </div>
      </div>
    </Panel>
  )
}

/** Growth-stage read: a headline and short icon chips; the full reason is in each chip's tooltip. */
function GrowthRead({ p }: { p: Potential }) {
  const tone = p.tone === 'good' ? { box: 'border-(--up)/30 bg-(--up-bg)', ink: 'text-(--up)' } : p.tone === 'watch' ? { box: 'border-(--down)/30 bg-(--down-bg)', ink: 'text-(--down)' } : { box: 'border-(--warn)/30 bg-(--warn-bg)', ink: 'text-(--warn)' }
  const Head = p.tone === 'good' ? (p.label.startsWith('Profitable') ? TrendingUp : Sprout) : AlertTriangle
  const tags = p.tags ?? []
  return (
    <div className={cn('rounded-xl border p-2.5', tone.box)}>
      <p className={cn('flex items-center gap-1.5 text-xs font-semibold', tone.ink)}>
        <Head className="size-3.5" aria-hidden />
        {p.label}
      </p>
      {tags.length ? (
        <div className="mt-2 flex flex-wrap gap-1">
          {tags.map((t, i) => {
            const Icon = TAG_ICON[t.icon] ?? Info
            return (
              <Tip key={t.text} content={p.points[i]}>
                <span tabIndex={0} className="inline-flex items-center gap-1 rounded-full bg-(--panel)/70 px-2 py-0.5 text-[11px] font-medium text-(--fg)">
                  <Icon className="size-3 text-(--muted)" aria-hidden />
                  {t.text}
                </span>
              </Tip>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
