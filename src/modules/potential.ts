/**
 * Growth-stage read. A company can lose money and still be in great shape: fast revenue growth,
 * strong gross margins, positive free cash flow or narrowing losses are what investors look for
 * before profits arrive. The screening rating punishes losses, so this read puts them in context.
 */

export type PotentialTone = 'good' | 'info' | 'watch'

export type Potential = {
  /** Short headline, e.g. "Losing money, strong potential". */
  label: string
  tone: PotentialTone
  /** Plain-English reasons, strongest first. */
  points: string[]
  /** Icon + 1-3 word label per point, same order and count as `points`. */
  tags: PotentialTag[]
}

export type PotentialIcon = 'growth' | 'margin' | 'fcf' | 'losses' | 'runway' | 'slow'
export type PotentialTag = { icon: PotentialIcon; text: string }

const pct = (v: number) => `${(v * 100).toFixed(0)}%`

/**
 * @param v metric values by id (fractions for %), e.g. { 'rev-growth': 0.43, 'gross-margin': 0.66 }
 * @param prior prior-year values by metric id
 * @param cash cash & equivalents, for runway when free cash flow is negative
 * @param fcfAnnual free cash flow over a year (negative = burn)
 */
export function readPotential(
  v: Record<string, number | null | undefined>,
  prior: Record<string, number | undefined> = {},
  cash?: number,
  fcfAnnual?: number,
): Potential | null {
  const rev = v['rev-growth']
  const gm = v['gross-margin']
  const om = v['operating-margin']
  const nm = v['net-margin']
  const fcfm = v['fcf-margin']
  if (rev == null && om == null && nm == null) return null

  const losing = (nm != null && nm < 0) || (om != null && om < 0)
  const omPrior = prior['operating-margin']
  const omDelta = om != null && omPrior != null ? om - omPrior : null

  if (!losing) {
    if (rev != null && rev >= 0.2) {
      return {
        label: 'Profitable and growing fast',
        tone: 'good',
        points: [`Revenue up ${pct(rev)} while making money.`],
        tags: [{ icon: 'growth', text: `+${pct(rev)} revenue` }],
      }
    }
    return null
  }

  const points: string[] = []
  const tags: PotentialTag[] = []
  const add = (point: string, icon: PotentialIcon, text: string) => { points.push(point); tags.push({ icon, text }) }
  let strong = 0
  if (rev != null && rev >= 0.2) { strong++; add(`Revenue up ${pct(rev)}: customers are buying fast.`, 'growth', `+${pct(rev)} revenue`) }
  if (gm != null && gm >= 0.5) { strong++; add(`${pct(gm)} gross margin: each sale is profitable before overhead.`, 'margin', `${pct(gm)} gross margin`) }
  if (fcfm != null && fcfm > 0) { strong++; add(`Free cash flow is positive (${pct(fcfm)} of revenue) despite the accounting loss.`, 'fcf', `FCF +${pct(fcfm)}`) }
  if (omDelta != null && omDelta >= 0.03) {
    strong++
    const pts = (omDelta * 100).toFixed(0)
    add(`Losses are shrinking: operating margin up ${pts} pts in a year.`, 'losses', `Margin +${pts} pts`)
  }
  if (fcfAnnual != null && fcfAnnual < 0 && cash != null && cash > 0) {
    const years = cash / -fcfAnnual
    if (years >= 3) {
      strong++
      const y = years >= 10 ? '10+' : years.toFixed(0)
      add(`About ${y} years of cash at the current burn.`, 'runway', `${y} yrs cash`)
    } else {
      add(`Only about ${years < 1 ? 'under 1 year' : `${years.toFixed(1)} years`} of cash at the current burn.`, 'runway', years < 1 ? '<1 yr cash' : `${years.toFixed(1)} yrs cash`)
    }
  }

  const slowGrowth = rev != null && rev < 0.1
  if (strong >= 3 && !slowGrowth) return { label: 'Losing money, strong potential', tone: 'good', points, tags }
  if (strong >= 2) return { label: 'Losing money, some promise', tone: 'info', points, tags }
  if (slowGrowth) {
    points.unshift(`Revenue growth is only ${pct(rev as number)}.`)
    tags.unshift({ icon: 'slow', text: `Slow growth ${pct(rev as number)}` })
  }
  return { label: 'Losing money, few offsets', tone: 'watch', points, tags }
}
