import { GOOD_DIRECTION, INDUSTRY_ROW_FOR } from '@/modules/prior'
import type { Metric, ModuleResult } from '@/modules/types'
import { cn } from '@/lib/utils'
import { formatMetric } from './format'
import { GLOSSARY } from './glossary'
import { BookOpen, Info, Percent, Hash, X as Times, CalendarDays, DollarSign, Gauge, Star } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Fold, Panel } from './ui'
import { readTone } from './tables'

/** Change vs. one year earlier, as text, or null when there is nothing meaningful to show. */
export function deltaLabel(m: Metric, prior: number | undefined): { text: string; diff: number } | null {
  if (m.value === null || prior === undefined || m.unit === 'usd') return null
  const diff = m.value - prior
  let text: string
  switch (m.unit) {
    case '%': text = `${(diff * 100).toFixed(1)} pts`; break
    case 'x': text = `${diff.toFixed(2)}x`; break
    case 'days': text = `${Math.round(diff)} d`; break
    default: text = diff.toFixed(Number.isInteger(m.value) ? 0 : 2)
  }
  if (Number.parseFloat(text) === 0) return null
  return { text: `${diff > 0 ? '+' : ''}${text}`, diff }
}

/** Tooltip: what the ratio means and which direction is better. */
function tip(m: Metric): string | undefined {
  const meaning = GLOSSARY[m.id]
  if (!meaning) return m.hint
  const good = GOOD_DIRECTION[m.id]
  return good ? `${meaning} ${good === 'higher' ? 'Higher' : 'Lower'} is better.` : meaning
}

export function deltaTone(id: string, diff: number): string {
  const good = GOOD_DIRECTION[id]
  if (!good) return 'text-(--muted)'
  return (diff > 0) === (good === 'higher') ? 'text-(--up)' : 'text-(--down)'
}

/** The ratio book groups rows by unit so one column never mixes percentages, multiples and dollars. */
const UNIT_GROUPS: { unit: Metric['unit']; label: string; icon: LucideIcon }[] = [
  { unit: '%', label: 'Percentages', icon: Percent },
  { unit: 'pts', label: 'Points', icon: Hash },
  { unit: 'x', label: 'Multiples', icon: Times },
  { unit: 'days', label: 'Days', icon: CalendarDays },
  { unit: 'usd', label: 'Dollar amounts', icon: DollarSign },
  { unit: 'score', label: 'Scores', icon: Gauge },
]

/** The few ratios most people check first. Everything else is folded. */
const HEADLINE = ['rev-growth', 'gross-margin', 'operating-margin', 'fcf-margin', 'current-ratio', 'debt-equity']

const LEGEND = 'Small figure: change vs. a year earlier. Marker: vs. industry (● favorable, ○ unfavorable, ◐ on par). Green favorable, red unfavorable.'

function Row({ m, prior, industry }: { m: Metric; prior: Record<string, number>; industry?: ModuleResult }) {
  const d = deltaLabel(m, prior[m.id])
  const ind = industry?.metrics.find((x) => x.id === INDUSTRY_ROW_FOR[m.id])?.compare
  const dot = ind && ind.flag !== 'n/a' ? readTone[ind.read] : null
  return (
    <tr className="border-b border-(--line) last:border-0">
      <td className="px-4 py-1.5">
        <span className={cn('text-xs', GLOSSARY[m.id] && 'cursor-help underline decoration-(--line) decoration-dotted underline-offset-2')} title={tip(m)}>{m.label}</span>
        {dot ? <span className={cn('ml-1.5 text-[10px]', dot)} title={`${ind!.read} vs. industry`}>{ind!.read === 'Favorable' ? '●' : ind!.read === 'Unfavorable' ? '○' : '◐'}<span className="sr-only"> {ind!.read} vs. industry</span></span> : null}
      </td>
      <td className="px-4 py-1.5 text-right">
        <span className="num block text-xs font-medium">{formatMetric(m)}</span>
        {d ? <span className={cn('num block text-[10px]', deltaTone(m.id, d.diff))} title="Change vs. one year earlier">{d.diff > 0 ? '▲' : '▼'} {d.text.replace(/^[+-]/, '')}</span> : null}
      </td>
    </tr>
  )
}

export function RatioBook({ rows, prior, industry }: { rows: { m: Metric }[]; prior: Record<string, number>; industry?: ModuleResult }) {
  const headline = HEADLINE.map((id) => rows.find(({ m }) => m.id === id)?.m).filter((m): m is Metric => !!m)
  return (
    <Panel id="ratios" title="Ratio book" icon={BookOpen} className="min-h-60 flex-1" right={<span title={LEGEND} className="cursor-help text-(--muted)"><Info className="size-4" aria-label={LEGEND} /></span>}>
      <div className="min-h-0 overflow-y-auto">
        {headline.length ? (
          <div className="border-b border-(--line)">
            <p className="flex items-center gap-1.5 px-4 pt-2.5 pb-1 text-xs font-medium"><Star className="size-3.5 text-(--accent)" aria-hidden /> Key ratios</p>
            <table className="w-full text-left"><tbody>{headline.map((m) => <Row key={m.id} m={m} prior={prior} industry={industry} />)}</tbody></table>
          </div>
        ) : null}
        {UNIT_GROUPS.map(({ unit, label, icon }) => {
          const group = rows.filter(({ m }) => m.unit === unit && !HEADLINE.includes(m.id))
          if (!group.length) return null
          return (
            <Fold key={unit} title={label} icon={icon} meta={group.length}>
              <table className="w-full text-left"><tbody>{group.map(({ m }) => <Row key={m.id} m={m} prior={prior} industry={industry} />)}</tbody></table>
            </Fold>
          )
        })}
      </div>
    </Panel>
  )
}
