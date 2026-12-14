import { NextResponse } from 'next/server'
import benchmarks from '@/data/industry-benchmarks.json'
import tickerData from '@/data/industry-tickers.json'
import { companySic } from '@/lib/edgar'
import type { IndustryBenchmark } from '@/lib/financials'
import { industryForSic } from '@/lib/industry'

type Row = Record<string, number | null>
const industries = benchmarks.industries as unknown as Record<string, Row & { firms: number }>
const tickers = tickerData.tickers as Record<string, string>

function build(name: string): IndustryBenchmark | null {
  const row = industries[name]
  if (!row) return null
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

/**
 * GET /api/industry?cik=1640147&ticker=SNOW -> the filer's industry benchmark (or null).
 * One industry, picked from the SEC SIC code; Damodaran's ticker list is the fallback.
 */
export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams
  const cik = sp.get('cik')?.replace(/\D/g, '')
  const ticker = sp.get('ticker')?.trim().toUpperCase()
  let sic: string | undefined
  if (cik) sic = await companySic(cik).catch(() => undefined)
  const resolved = industryForSic(sic) ?? (ticker ? (tickers[ticker] ?? tickers[ticker.replace(/\./g, '-')]) : undefined)
  return NextResponse.json({
    industry: resolved ? build(resolved) : null,
    sic: sic ?? null,
    source: { name: benchmarks.source, url: benchmarks.url, note: benchmarks.note },
  })
}
