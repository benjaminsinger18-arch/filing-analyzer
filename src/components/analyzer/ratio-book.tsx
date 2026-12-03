import { Fragment } from 'react'
import { GOOD_DIRECTION, INDUSTRY_ROW_FOR } from '@/modules/prior'
import type { Metric, ModuleResult } from '@/modules/types'
import { cn } from '@/lib/utils'
import { formatMetric } from './format'
import { GLOSSARY } from './glossary'
import { Panel } from './ui'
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
const UNIT_GROUPS: { unit: Metric['unit']; label: string }[] = [
  { unit: '%', label: 'Percentages' },
  { unit: 'pts', label: 'Points' },
  { unit: 'x', label: 'Multiples (×)' },
  { unit: 'days', label: 'Days' },
  { unit: 'usd', label: 'Dollar amounts' },
  { unit: 'score', label: 'Scores' },
]

export function RatioBook({ rows, prior, industry }: { rows: { m: Metric }[]; prior: Record<string, number>; industry?: ModuleResult }) {
  return (
    <Panel id="ratios" title="Ratio book" className="min-h-60 flex-1">
      <p className="border-b border-(--line) px-3 py-1.5 text-[10px] text-(--muted)">
        Small figure: change vs. a year earlier. Marker: vs. industry (● favorable, ○ unfavorable, ◐ on par). Green favorable, red unfavorable.
      </p>
      <div className="min-h-0 overflow-y-auto">
        <table className="w-full text-left">
          <tbody>
            {UNIT_GROUPS.map(({ unit, label }) => {
              const group = rows.filter(({ m }) => m.unit === unit)
              if (!group.length) return null
              return (
                <Fragment key={unit}>
                  <tr className="border-b border-(--line) bg-(--panel-2)">
                    <th colSpan={2} scope="colgroup" className="px-3 py-1 text-left text-[10px] font-semibold tracking-wide text-(--muted) uppercase">{label}</th>
                  </tr>
                {group.map(({ m }) => {
                  const d = deltaLabel(m, prior[m.id])
                  const ind = industry?.metrics.find((x) => x.id === INDUSTRY_ROW_FOR[m.id])?.compare
                  const dot = ind && ind.flag !== 'n/a' ? readTone[ind.read] : null
                  return (
                    <tr key={m.id} className="border-b border-(--line)">
                      <td className="px-3 py-1.5">
                        <span className={cn('text-xs', GLOSSARY[m.id] && 'cursor-help underline decoration-(--line) decoration-dotted underline-offset-2')} title={tip(m)}>{m.label}</span>
                        {dot ? <span className={cn('ml-1.5 text-[10px]', dot)} title={`${ind!.read} vs. industry`}>{ind!.read === 'Favorable' ? '●' : ind!.read === 'Unfavorable' ? '○' : '◐'}<span className="sr-only"> {ind!.read} vs. industry</span></span> : null}
                      </td>
                      <td className="px-3 py-1.5 text-right">
                        <span className="num block text-xs">{formatMetric(m)}</span>
                        {d ? <span className={cn('num block text-[10px]', deltaTone(m.id, d.diff))} title="Change vs. one year earlier">{d.diff > 0 ? '▲' : '▼'} {d.text.replace(/^[+-]/, '')}</span> : null}
                      </td>
                    </tr>
                  )
                })}
                </Fragment>
              )
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  )
}
