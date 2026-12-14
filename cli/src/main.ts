// Filing Analyzer command line. Same parser, ratio modules and rating as the web app (src/), bundled into
// one file by `npm run cli:build`. Every push to main that touches the analysis code republishes it to npm.
import { readFileSync } from 'node:fs'
import benchmarks from '@/data/industry-benchmarks.json'
import tickerData from '@/data/industry-tickers.json'
import { companyList, companySic, EdgarError, fetchFilingHtml, latestFilings, lookupCik } from '@/lib/edgar'
import type { Financials, IndustryBenchmark } from '@/lib/financials'
import { industryForSic } from '@/lib/industry'
import { normalize, NotIxbrlError } from '@/lib/ixbrl/normalize'
import { isIxbrl, parseIxbrl } from '@/lib/ixbrl/parse'
import { rankCompanies } from '@/lib/search'
import { priorValues } from '@/modules/prior'
import { runModules } from '@/modules/registry'
import type { Metric, ModuleResult } from '@/modules/types'

declare const __VERSION__: string

const NEEDS_UA = 'SEC requires your name and email in every request. Set it once, for example:\n  export SEC_USER_AGENT="Jane Doe jane@example.com"\nIt is sent only to sec.gov.'

const HELP = `filing-analyzer ${__VERSION__}: analyze SEC 10-K and 10-Q filings.

Usage:
  filing-analyzer search <company name or ticker>
  filing-analyzer filings <ticker> [--form 10-K|10-Q] [--limit 8]
  filing-analyzer analyze <ticker | sec.gov filing URL | saved .htm file> [options]

Analyze options:
  --form 10-K|10-Q    which form to pick for a ticker (default 10-K)
  --nth 2             pick the 2nd most recent filing of that form instead of the latest
  --price 187.50      share price, for P/E and other valuation ratios
  --industry "<name>" compare to this Damodaran industry instead of the matched one
  --json              print the full result as JSON instead of a report

Not investment advice: a rules-based screen of one filing.
SEC requires your name and email in every request: export SEC_USER_AGENT="Your Name you@example.com" (sent only to sec.gov).
A saved .htm filing is analyzed offline and needs neither.`

type Args = { _: string[]; [k: string]: string | boolean | string[] }
function parseArgs(argv: string[]): Args {
  const a: Args = { _: [] }
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i]
    if (t.startsWith('--')) {
      const k = t.slice(2)
      const next = argv[i + 1]
      if (next === undefined || next.startsWith('--')) a[k] = true
      else {
        a[k] = next
        i++
      }
    } else a._.push(t)
  }
  return a
}

type Row = Record<string, number | null>
const industries = benchmarks.industries as unknown as Record<string, Row & { firms: number }>
const tickers = tickerData.tickers as Record<string, string>
function industryFor(name: string | undefined): IndustryBenchmark | undefined {
  if (!name) return undefined
  const row = industries[name]
  if (!row) return undefined
  const { firms, ...values } = row
  const financial = /bank|insurance|brokerage|investments|reinsurance|financial|r\.e\.i\.t|real estate/i.test(name)
  const marketName = financial ? 'Total Market' : 'Total Market (without financials)'
  const m = industries[marketName]
  let market: IndustryBenchmark['market']
  if (m) {
    const { firms: mFirms, ...mValues } = m
    market = { name: marketName, firms: mFirms, values: mValues }
  }
  return { name, asOf: benchmarks.asOf, firms, values, market }
}

function fmt(m: Metric): string {
  if (m.value === null) return 'n/a'
  const v = m.value
  switch (m.unit) {
    case '%':
      return (v * 100).toFixed(1) + '%'
    case 'x':
      return v.toFixed(2) + 'x'
    case 'days':
      return v.toFixed(0) + ' days'
    case 'usd':
      return Math.abs(v) >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : Math.abs(v) >= 1e9 ? '$' + (v / 1e9).toFixed(2) + 'B' : Math.abs(v) >= 1e6 ? '$' + (v / 1e6).toFixed(1) + 'M' : '$' + v.toFixed(2)
    case 'pts':
      return (v * 100).toFixed(1) + ' pts'
    default:
      return Number.isInteger(v) ? String(v) : v.toFixed(2)
  }
}

async function resolveFiling(target: string, a: Args): Promise<Financials> {
  let html: string
  let url: string | undefined
  if (/^https?:\/\//.test(target)) {
    url = target
    html = await fetchFilingHtml(target)
  } else if (/\.(x?html?)$/i.test(target)) {
    html = readFileSync(target, 'utf8')
  } else {
    const form = String(a.form || '10-K').toUpperCase()
    const nth = Math.max(1, Number(a.nth) || 1)
    const { cik, name } = await lookupCik(target)
    const list = await latestFilings(cik, [form], nth)
    const pick = list[nth - 1]
    if (!pick) throw new EdgarError(`No ${form} number ${nth} found for ${name}. Try --form ${form === '10-K' ? '10-Q' : '10-K'}.`, 404)
    url = pick.url
    html = await fetchFilingHtml(url)
  }
  const parsed = parseIxbrl(html)
  if (!isIxbrl(parsed)) throw new NotIxbrlError('This filing has no inline-XBRL data (filings before 2019 are not supported).')
  return normalize(parsed, url)
}

function report(fin: Financials, results: Record<string, ModuleResult>, prior: Record<string, number>): string {
  const r = results.rating?.rating
  const L: string[] = []
  L.push(`# ${fin.meta.name}${fin.meta.ticker ? ` (${fin.meta.ticker})` : ''}: ${fin.meta.form}, period ended ${fin.meta.periodEnd}`)
  if (fin.meta.sourceUrl) L.push(`Source: ${fin.meta.sourceUrl}`)
  if (fin.industry) L.push(`Industry benchmark: ${fin.industry.name} (Damodaran, ${fin.industry.firms} US firms, as of ${fin.industry.asOf})`)
  else L.push('Industry benchmark: none matched (pass --industry "<name>" to pick one)')
  if (fin.basis === 'quarter') L.push('Quarterly filing: ratios marked (annualized) scale one quarter to a year.')
  L.push('')
  if (r) {
    L.push(`## Screening rating: ${r.composite === null ? 'n/a' : Math.floor(r.composite * 10) / 10} / 100 (${r.tier})`)
    L.push(`Based on ${r.used} of ${r.total} rubric metrics.${r.note ? ' ' + r.note : ''}`)
    L.push('')
    L.push('| Category | Score | What fed it |')
    L.push('|:---|---:|:---|')
    for (const c of r.categories) L.push(`| ${c.label} | ${c.score === null ? 'n/a' : Math.round(c.score)} | ${c.basis.join('; ') || 'n/a'} |`)
    L.push('')
  }
  for (const [id, res] of Object.entries(results)) {
    if (id === 'rating' || id === 'notes') continue
    const rows = res.metrics.filter((m) => m.value !== null || m.compare)
    if (!rows.length) continue
    L.push(`## ${res.title}`)
    L.push('| Metric | Value | Prior period | Industry | Formula |')
    L.push('|:---|---:|---:|:---|:---|')
    for (const m of rows) {
      const p = prior[m.id]
      const pm = p === undefined ? '' : fmt({ ...m, value: p })
      const c = m.compare
      const ind = c && c.flag !== 'n/a' ? `${c.read} vs ${fmt({ ...m, value: c.benchmark })}` : ''
      L.push(`| ${m.label}${m.annualized ? ' (annualized)' : ''} | ${fmt(m)} | ${pm} | ${ind} | ${m.formula.replace(/\|/g, '/')} |`)
    }
    L.push('')
  }
  const notes = [...(results.notes?.notes ?? []), ...Object.entries(results).filter(([k]) => k !== 'notes').flatMap(([, v]) => v.notes)]
  if (notes.length) {
    L.push('## Observations')
    for (const n of notes) L.push(`- [${n.tone}] ${n.text}`)
    L.push('')
  }
  L.push('Not investment advice: a rules-based screen of one filing. It ignores price trends, news and management.')
  return L.join('\n')
}

async function main() {
  const a = parseArgs(process.argv.slice(2))
  const [cmd, ...rest] = a._
  if (a.version) return console.log(__VERSION__)
  if (!cmd || a.help || cmd === 'help') return console.log(HELP)
  const localFile = cmd === 'analyze' && /\.(x?html?)$/i.test(rest[0] ?? '')
  if (!process.env.SEC_USER_AGENT?.includes('@') && !localFile) throw new EdgarError(NEEDS_UA, 400)
  if (cmd === 'search') {
    const q = rest.join(' ')
    if (!q) throw new EdgarError('Give a company name or ticker.', 400)
    const hits = rankCompanies(await companyList(), q, Number(a.limit) || 8)
    if (a.json) return console.log(JSON.stringify(hits, null, 2))
    if (!hits.length) return console.log(`No SEC registrant matches "${q}".`)
    for (const h of hits) console.log(`${h.ticker}\t${h.name}\tCIK ${h.cik}`)
    return
  }
  if (cmd === 'filings') {
    const t = rest[0]
    if (!t) throw new EdgarError('Give a ticker.', 400)
    const forms = a.form ? [String(a.form).toUpperCase()] : ['10-K', '10-Q']
    const { cik, name } = await lookupCik(t)
    const list = await latestFilings(cik, forms, Number(a.limit) || 8)
    if (a.json) return console.log(JSON.stringify({ cik, name, filings: list }, null, 2))
    console.log(`${name} (CIK ${cik})`)
    for (const f of list) console.log(`${f.form}\tperiod ${f.reportDate}\tfiled ${f.filingDate}\t${f.url}`)
    return
  }
  if (cmd === 'analyze') {
    const target = rest[0]
    if (!target) throw new EdgarError('Give a ticker, a sec.gov filing URL or a saved .htm file.', 400)
    const base = await resolveFiling(target, a)
    const t = base.meta.ticker?.toUpperCase()
    const sic = base.meta.cik ? await companySic(base.meta.cik).catch(() => undefined) : undefined
    const indName = typeof a.industry === 'string' ? a.industry : (industryForSic(sic) ?? (t ? (tickers[t] ?? tickers[t.replace(/\./g, '-')]) : undefined))
    if (typeof a.industry === 'string' && !industries[a.industry]) {
      const names = Object.keys(industries).filter((n) => n.toLowerCase().includes(String(a.industry).toLowerCase()))
      throw new EdgarError(`No industry named "${a.industry}". Close matches: ${names.slice(0, 8).join('; ') || 'none'}`, 400)
    }
    const price = Number(a.price)
    const fin: Financials = { ...base, price: price > 0 ? price : undefined, industry: industryFor(indName) }
    const results = runModules(fin)
    let prior: Record<string, number> = {}
    try {
      prior = priorValues(fin)
    } catch {}
    if (a.json) return console.log(JSON.stringify({ meta: fin.meta, basis: fin.basis, industry: fin.industry?.name ?? null, rating: results.rating?.rating, results, prior }, null, 2))
    return console.log(report(fin, results, prior))
  }
  throw new EdgarError(`Unknown command "${cmd}". Run filing-analyzer --help.`, 400)
}

main().catch((e) => {
  console.error('Error: ' + (e instanceof Error ? e.message : String(e)))
  process.exit(1)
})
