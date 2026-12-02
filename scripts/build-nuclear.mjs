// Builds src/data/nuclear/facts.json: a trimmed slice of SEC XBRL "company facts" for the
// public advanced-nuclear companies on the /nuclear page. Re-run to refresh: `npm run nuclear:build`.
// Needs SEC_USER_AGENT (in the environment or .env.local), same as the rest of the app.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const TICKERS = ['OKLO', 'SMR', 'NNE', 'LEU', 'BWXT']
const CONCEPTS = [
  'CashAndCashEquivalentsAtCarryingValue',
  'ShortTermInvestments',
  'MarketableSecuritiesCurrent',
  'AvailableForSaleSecuritiesDebtSecuritiesCurrent',
  'LongTermInvestments',
  'AvailableForSaleSecuritiesDebtSecuritiesNoncurrent',
  'NetCashProvidedByUsedInOperatingActivities',
  'PaymentsToAcquirePropertyPlantAndEquipment',
  'NetIncomeLoss',
  'Revenues',
  'RevenueFromContractWithCustomerExcludingAssessedTax',
  'ProceedsFromIssuanceOfCommonStock',
  'ProceedsFromIssuanceOrSaleOfEquity',
  'WeightedAverageNumberOfSharesOutstandingBasic',
]
const OUT = new URL('../src/data/nuclear/facts.json', import.meta.url)

function userAgent() {
  if (process.env.SEC_USER_AGENT) return process.env.SEC_USER_AGENT
  const env = new URL('../.env.local', import.meta.url)
  if (existsSync(env)) {
    const m = readFileSync(env, 'utf8').match(/^SEC_USER_AGENT=(.*)$/m)
    if (m) return m[1].trim().replace(/^["']|["']$/g, '')
  }
  throw new Error('Set SEC_USER_AGENT ("Your Name you@example.com") in the environment or .env.local')
}
const UA = userAgent()
const get = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
  return res.json()
}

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
    // Keep only 10-K / 10-Q facts from the last ~3 years to keep the file small.
    facts[c] = usd
      .filter((f) => (f.form === '10-K' || f.form === '10-Q') && f.end >= '2023-01-01')
      .map(({ start, end, val, fy, fp, form, filed }) => ({ start, end, val, fy, fp, form, filed }))
  }
  out.companies[t] = { name: cf.entityName, cik, facts }
  await new Promise((r) => setTimeout(r, 150)) // stay well under SEC's 10 requests/second
}
writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n')
console.log('wrote', Object.keys(out.companies).length, 'companies')
