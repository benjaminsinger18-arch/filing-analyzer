// Builds src/data/nuclear/facts.json for the public companies on the /nuclear page. Re-run to refresh:
// `npm run nuclear:build`. Needs SEC_USER_AGENT (in the environment or .env.local), same as the rest of the app.
// Every source is free and needs no API key:
// - SEC XBRL company facts: cash, burn, fundraising, shares (a trimmed slice of the concepts the page reads)
// - SEC submissions: the latest 8-K event filings
// - USAspending.gov: federal contracts and grants (DOE, DoD and others) started since 2019
// - Yahoo Finance chart endpoint (unofficial, same one the analyzer uses): latest share price for market cap
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

// Must match src/data/nuclear/public.ts, and CONCEPTS must cover CONCEPTS in src/lib/nuclear.ts (tests check both).
const TICKERS = ['OKLO', 'SMR', 'XE', 'NNE', 'IMSR', 'NKLR', 'FISN', 'LEU', 'BWXT', 'ASPI', 'STDN', 'LTBR']
const CONCEPTS = [
  'CashAndCashEquivalentsAtCarryingValue',
  'CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents',
  'ShortTermInvestments',
  'MarketableSecuritiesCurrent',
  'AvailableForSaleSecuritiesDebtSecuritiesCurrent',
  'DebtSecuritiesAvailableForSaleExcludingAccruedInterestCurrent',
  'HeldToMaturitySecuritiesCurrent',
  'LongTermInvestments',
  'AvailableForSaleSecuritiesDebtSecuritiesNoncurrent',
  'MarketableSecuritiesNoncurrent',
  'DebtSecuritiesAvailableForSaleExcludingAccruedInterestNoncurrent',
  'NetCashProvidedByUsedInOperatingActivities',
  'PaymentsToAcquirePropertyPlantAndEquipment',
  'PaymentsToAcquireProductiveAssets',
  'PaymentsToAcquireMachineryAndEquipment',
  'NetIncomeLoss',
  'Revenues',
  'RevenueFromContractWithCustomerExcludingAssessedTax',
  'ProceedsFromIssuanceOfCommonStock',
  'ProceedsFromIssuanceOrSaleOfEquity',
  'ProceedsFromIssuanceInitialPublicOffering',
  'ProceedsFromIssuanceOfPrivatePlacement',
  'StockIssuedDuringPeriodValueNewIssues',
  'WeightedAverageNumberOfSharesOutstandingBasic',
  'WeightedAverageNumberOfShareOutstandingBasicAndDiluted',
  'WeightedAverageNumberOfDilutedSharesOutstanding',
  'ResearchAndDevelopmentExpense',
  'ShareBasedCompensation',
  'LongTermDebt',
  'LongTermDebtNoncurrent',
]
// Periodic reports, including amendments (BWXT filed its Q2 2026 report as a 10-Q/A).
const FORMS = new Set(['10-K', '10-Q', '10-K/A', '10-Q/A'])
const OUT = new URL('../src/data/nuclear/facts.json', import.meta.url)

function userAgent() {
  if (process.env.SEC_USER_AGENT) return process.env.SEC_USER_AGENT
  const env = new URL('../.env.local', import.meta.url)
  if (existsSync(env)) {
    const m = readFileSync(env, 'utf8').match(/^SEC_USER_AGENT=(.*)$/m)
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  }
  // CI without a configured secret: a generic contact (the SEC asks for one; this keeps personal details out of logs).
  console.warn('SEC_USER_AGENT not set; using a generic contact')
  return 'filing-analyzer research admin@example.com'
}
const UA = userAgent()
const get = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

/**
 * How each company appears as a federal award recipient: search text for USAspending, plus a pattern
 * that the recipient name must match (the search is fuzzy: "OKLO" also finds "TOKLO TECHNOLOGIES").
 * Centrus contracts go to its subsidiary American Centrifuge Operating.
 */
const RECIPIENTS = {
  OKLO: ['OKLO', /^OKLO\b/i],
  SMR: ['NUSCALE', /^NUSCALE/i],
  XE: ['X ENERGY', /^X[- ]?ENERGY,? LLC/i],
  NNE: ['NANO NUCLEAR', /^NANO NUCLEAR/i],
  IMSR: ['TERRESTRIAL ENERGY', /^TERRESTRIAL ENERGY/i],
  NKLR: ['TERRA INNOVATUM', /^TERRA INNOVATUM/i],
  FISN: ['DEEP FISSION', /^DEEP FISSION/i],
  LEU: ['AMERICAN CENTRIFUGE', /^(CENTRUS|AMERICAN CENTRIFUGE OPERATING)/i],
  BWXT: ['BWX', /^BWX/i],
  ASPI: ['ASP ISOTOPES', /^ASP ISOTOPES/i],
  STDN: ['STANDARD NUCLEAR', /^STANDARD NUCLEAR/i],
  LTBR: ['LIGHTBRIDGE', /^LIGHTBRIDGE/i],
}
const AWARD_SINCE = '2019-01-01'
const AWARD_GROUPS = { contract: ['A', 'B', 'C', 'D'], grant: ['02', '03', '04', '05'] }

async function federalAwards(ticker) {
  const [text, pattern] = RECIPIENTS[ticker]
  const awards = []
  for (const [kind, codes] of Object.entries(AWARD_GROUPS)) {
    const res = await fetch('https://api.usaspending.gov/api/v2/search/spending_by_award/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filters: { recipient_search_text: [text], award_type_codes: codes, time_period: [{ start_date: AWARD_SINCE, end_date: new Date().toISOString().slice(0, 10) }] },
        fields: ['Award ID', 'Recipient Name', 'Award Amount', 'Awarding Agency', 'Start Date', 'Description', 'generated_internal_id'],
        limit: 100,
        sort: 'Award Amount',
        order: 'desc',
      }),
    })
    if (!res.ok) throw new Error(`USAspending ${ticker}: HTTP ${res.status}`)
    for (const r of (await res.json()).results ?? []) {
      // Only awards that started since AWARD_SINCE: decades-old site-management contracts would swamp the totals.
      if (!pattern.test(r['Recipient Name'] ?? '') || !r['Award Amount'] || (r['Start Date'] ?? '') < AWARD_SINCE) continue
      awards.push({
        kind,
        amount: r['Award Amount'],
        agency: r['Awarding Agency'],
        start: r['Start Date'],
        description: (r.Description ?? '').slice(0, 140),
        url: r.generated_internal_id ? `https://www.usaspending.gov/award/${r.generated_internal_id}` : undefined,
      })
    }
  }
  awards.sort((a, b) => b.amount - a.amount)
  return { since: AWARD_SINCE, total: awards.reduce((s, a) => s + a.amount, 0), count: awards.length, top: awards.slice(0, 5) }
}

/** 8-K item codes, in plain words. */
const ITEMS = {
  '1.01': 'Material agreement',
  '1.02': 'Agreement ended',
  '2.01': 'Acquisition or sale',
  '2.02': 'Results',
  '2.03': 'New debt',
  '3.02': 'Unregistered share sale',
  '3.03': 'Shareholder rights changed',
  '5.02': 'Leadership change',
  '5.03': 'Bylaws changed',
  '5.07': 'Shareholder vote',
  '7.01': 'Investor update',
  '8.01': 'Other event',
}

function recentEvents(sub, cik) {
  const r = sub.filings?.recent ?? {}
  const out = []
  for (let i = 0; i < (r.form?.length ?? 0) && out.length < 6; i++) {
    if (r.form[i] !== '8-K') continue
    const items = (r.items[i] ?? '').split(',').map((x) => x.trim()).filter((x) => ITEMS[x])
    if (!items.length) continue
    out.push({
      date: r.filingDate[i],
      items: [...new Set(items.map((x) => ITEMS[x]))],
      url: `https://www.sec.gov/Archives/edgar/data/${Number(cik)}/${r.accessionNumber[i].replaceAll('-', '')}/${r.primaryDocument[i]}`,
    })
  }
  return out
}

/** Shares outstanding from the cover page of the latest report, summed across share classes. */
function sharesOutstanding(cf) {
  const xs = cf.facts?.dei?.EntityCommonStockSharesOutstanding?.units?.shares ?? []
  if (!xs.length) return null
  const latest = xs.reduce((a, b) => (b.filed > a.filed || (b.filed === a.filed && b.end > a.end) ? b : a))
  const same = xs.filter((f) => f.accn === latest.accn && f.end === latest.end)
  return { val: same.reduce((s, f) => s + f.val, 0), asOf: latest.end }
}

async function latestPrice(ticker) {
  const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  })
  if (!res.ok) return null
  const meta = (await res.json()).chart?.result?.[0]?.meta
  if (!meta?.regularMarketPrice) return null
  return { val: meta.regularMarketPrice, asOf: new Date(meta.regularMarketTime * 1000).toISOString().slice(0, 10) }
}

const pause = (ms) => new Promise((r) => setTimeout(r, ms))

const tickers = await get('https://www.sec.gov/files/company_tickers.json')
const out = { fetchedAt: new Date().toISOString().slice(0, 10), companies: {} }
for (const t of TICKERS) {
  const hit = Object.values(tickers).find((c) => c.ticker === t)
  if (!hit) throw new Error(`ticker ${t} not found`)
  const cik = String(hit.cik_str).padStart(10, '0')
  const cf = await get(`https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`)
  const facts = {}
  for (const c of CONCEPTS) {
    const units = cf.facts?.['us-gaap']?.[c]?.units
    const usd = units?.USD ?? units?.shares
    if (!usd) continue
    // Keep only periodic-report facts from the last ~3 years to keep the file small.
    facts[c] = usd
      .filter((f) => FORMS.has(f.form) && f.end >= '2023-01-01')
      .map(({ start, end, val, fy, fp, form, filed }) => ({ start, end, val, fy, fp, form, filed }))
  }
  await pause(150) // stay well under SEC's 10 requests/second
  const sub = await get(`https://data.sec.gov/submissions/CIK${cik}.json`)
  await pause(150)
  out.companies[t] = {
    name: cf.entityName,
    cik,
    facts,
    shares: sharesOutstanding(cf),
    price: await latestPrice(t),
    events: recentEvents(sub, cik),
    federal: await federalAwards(t),
  }
  console.log(t, 'ok')
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')
console.log('wrote', Object.keys(out.companies).length, 'companies')
