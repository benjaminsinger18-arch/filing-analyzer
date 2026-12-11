# Filing Analyzer

**Drop in any SEC 10-K or 10-Q and get every key ratio, a Piotroski / Altman health check and a transparent 0-100 rating, with the formula and source behind every number.**

[![CI](https://github.com/benjaminsinger18-arch/filing-analyzer/actions/workflows/ci.yml/badge.svg)](https://github.com/benjaminsinger18-arch/filing-analyzer/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/github/license/benjaminsinger18-arch/filing-analyzer)](LICENSE)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![Node 20.9+](https://img.shields.io/badge/Node-20.9%2B-5FA04E?logo=nodedotjs&logoColor=white)

![Filing Analyzer showing Apple's 10-K: rating panel, ratio book and statement chart](docs/images/hero.png)

<details>
<summary>Watch a 12-second demo: search, load a 10-K, read the rating</summary>

![Searching for Microsoft, picking its latest 10-K and reading the screening rating](docs/images/demo.gif)

</details>

> **Not investment advice.** The rating is a rules-based screen of one filing. It does not tell you to buy, sell or hold anything, and it ignores price trends, news and management.

## What it does

- **Finds filings for you.** Type a company name or ticker, pick a 10-K (annual) or 10-Q (quarterly), and it loads the filing straight from the SEC. Or drop in a downloaded filing file.
- **Calculates the ratios.** Margins, liquidity, debt, efficiency, growth and cash flow. Click any ratio to see its formula with the exact figures it used.
- **Scores financial health.** Piotroski F-score and Altman Z-score, plus a 0 to 100 screening rating with the rubric shown in full.
- **Compares to the market.** Industry averages (Damodaran) and market ratios such as P/E and EV/EBITDA (Finnhub).
- **Compares periods and companies.** Two filings side by side, a five-year trend chart for any ratio, and CSV export.
- **Shares a view with one link.** The URL always holds the current filing and settings.

## Advanced nuclear tracker

[`/nuclear`](https://filing-analyzer.vercel.app/nuclear) is a live control-room page for the advanced-nuclear industry: who has the cash to build reactors, and what the grid looks like right now. Every source is free.

| Panel | Source | Refresh |
| --- | --- | --- |
| US reactor fleet map (output of every reactor today) | NRC daily status via FEMA ArcGIS | hourly |
| Capacity offline, US nuclear generation | EIA API v2 (free key, `EIA_API_KEY`) | hourly |
| Uranium spot price | IMF via FRED | hourly |
| Nuclear share of electricity | Our World in Data (Ember), CC BY | hourly |
| Headlines | Google News RSS (titles and links only) | hourly |
| Stock lines, market cap | Yahoo Finance chart endpoint (unofficial) | hourly |
| Cash, burn, runway, fundraising, dilution, 8-Ks | SEC XBRL company facts and submissions | nightly |
| Federal contracts and grants | USAspending.gov | nightly |
| NRC licensing pipeline, private companies | Curated by hand, every row sourced | manual |

The page is cached and regenerated hourly (`'use cache'` + `cacheLife('hours')`). A GitHub Action (`.github/workflows/nuclear-data.yml`) rebuilds the SEC and award data every night with `npm run nuclear:build`, runs the tests, and commits `facts.json` only when it changed. A feed that fails is simply left off the page. The briefing lines are fixed rules over the numbers shown, not AI-written.

## How it works

```mermaid
flowchart LR
    A[Ticker or company name] --> B["/api/search + /api/edgar<br/>(CIK lookup, filing list)"]
    B --> C["fetchFilingHtml<br/>(sec.gov allowlist)"]
    U[Dropped-in .htm] --> D
    C --> D["parseIxbrl<br/>(inline XBRL facts)"]
    D --> E["normalize<br/>(standard line items + provenance)"]
    E --> F["runModules<br/>(11 ratio modules, rating, observations)"]
    G[(Damodaran industry averages)] -.-> F
    H[(Finnhub / Alpha Vantage / Yahoo)] -.-> F
    F --> I["UI: rating panel, ratio book,<br/>charts, trend, compare, KaTeX appendix"]
```

A filing's numbers are read from the inline XBRL tags inside the HTML, mapped to standard line items with the source tag recorded, then handed to eleven small pure modules. Each metric declares its inputs, so the appendix can print the formula with real figures substituted and tests can pin every mapping. Parsing runs in the browser, so an uploaded filing never leaves your machine.

## Tech stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | Next.js 16, React 19 | API routes for the SEC and market lookups live next to the page; static where possible |
| Language | TypeScript, strict, zero `any` | Financial math should not have loose types |
| Parsing | htmlparser2 | Streams a multi-megabyte filing in the browser without a DOM round-trip |
| Charts | Recharts | Statement chart, trend lines and comparison bars from one dataset shape |
| Formulas | KaTeX | The appendix renders each ratio as real notation with the inputs filled in |
| Styling | Tailwind CSS v4 | Dark and light themes from one token set |
| Tests | Vitest, 65 tests | Parser, normalizer and every module run against fixture filings in CI |

## Command line

The same engine ships as the [`filing-analyzer`](https://www.npmjs.com/package/filing-analyzer) npm package, so you (or an AI agent) can run it without the web app:

```bash
export SEC_USER_AGENT="Your Name you@example.com"   # SEC requires a contact; sent only to sec.gov
npx filing-analyzer@latest analyze AAPL              # latest 10-K: rating, every ratio, industry comparison
npx filing-analyzer@latest analyze MSFT --form 10-Q --price 450
```

Commands: `search`, `filings`, `analyze` (`--form`, `--nth`, `--price`, `--industry`, `--json`). Source in [`cli/`](cli); release steps in [`cli/RELEASING.md`](cli/RELEASING.md). Every push to `main` that changes `src/lib`, `src/modules`, the industry data or `cli/` publishes a new version from GitHub Actions (`.github/workflows/cli-release.yml`), so `@latest` always matches this repo.

## Quickstart

```bash
git clone https://github.com/benjaminsinger18-arch/filing-analyzer.git
cd filing-analyzer
npm install
cp .env.example .env.local   # then set SEC_USER_AGENT to "Your Name you@example.com"
npm run dev                  # http://localhost:3000
```

The SEC requires a name and email on every request, so `SEC_USER_AGENT` is the one required setting. Uploading a downloaded filing works with no settings at all. Optional Finnhub and Alpha Vantage keys, deployment notes and troubleshooting are in [docs/SETUP.md](docs/SETUP.md).

## Screenshots

<details>
<summary>Appendix: every ratio with its formula and inputs</summary>

![Appendix view](docs/images/appendix.png)

</details>

<details>
<summary>Compare two filings side by side</summary>

![Compare view](docs/images/compare.png)

</details>

<details>
<summary>Five-year trend for any ratio</summary>

![Trend view](docs/images/trend.png)

</details>

## Engineering highlights

- **Provenance on every number.** Each metric carries the tags, figures and formula that produced it. The appendix shows the math; the UI labels anything filled from a provider ("Finnhub, TTM") and never overwrites a figure computed from the filing.
- **Eleven pure modules with a declared contract.** Profitability, liquidity, leverage, efficiency, growth, cash flow, banking, quality scores, valuation, industry and market each expose `run(fin, results)`. Adding an analysis is one file plus one registry line.
- **Banks are handled, not faked.** Financial institutions get net interest margin, efficiency ratio, provisions and loans/deposits instead of ratios that do not apply to them.
- **10-Q annualization.** Flow-over-balance ratios on a quarterly filing are scaled to a year and flagged, so a 10-Q and a 10-K read on the same scale.
- **In-browser iXBRL parsing.** Dropped-in filings are parsed client-side; the server only proxies allowlisted `sec.gov` URLs.
- **URL as state.** Ticker, form, filing, tabs and compare selection live in the address bar, so any view is a shareable link.
- **Strict TypeScript and 65 tests** over the parser, normalizer, gap-fill, prior-period and benchmark logic, run on every push by GitHub Actions.

## Roadmap

- Live demo on Vercel.
- 20-F and 40-F support for foreign filers.
- Peer selection: compare against a hand-picked set of tickers instead of the Damodaran industry average.
- Segment breakdowns where a filing tags them.
- Export the appendix as a PDF.

## Docs

- [Setup](docs/SETUP.md): run it locally, settings, deployment, troubleshooting
- [Using the app](docs/USING.md): walkthrough, how to read the colors, data sources and caveats
- [Developing](docs/DEVELOPING.md): scripts, folder map, pipeline, adding a module, tests

## License

MIT, Benjamin Singer. See [LICENSE](LICENSE).

Filing data from the US Securities and Exchange Commission. Industry data by Aswath Damodaran (NYU Stern). Market data from Finnhub, Alpha Vantage and Yahoo Finance.
