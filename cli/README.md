# filing-analyzer

Analyze any SEC 10-K or 10-Q from the command line: every key ratio, Piotroski F-score and Altman Z-score, a comparison with the company's industry (Damodaran averages) and a transparent 0-100 screening rating, with the formula behind every number. Same engine as the Filing Analyzer web app.

```sh
export SEC_USER_AGENT="Your Name you@example.com"   # SEC requires a contact; sent only to sec.gov
npx filing-analyzer@latest search "apple"
npx filing-analyzer@latest filings AAPL --form 10-K
npx filing-analyzer@latest analyze AAPL                 # latest 10-K
npx filing-analyzer@latest analyze MSFT --form 10-Q --price 450
npx filing-analyzer@latest analyze ./saved-filing.htm   # offline, no SEC request
npx filing-analyzer@latest analyze AAPL --json          # full result as JSON
```

Options for `analyze`: `--form 10-K|10-Q`, `--nth 2` (second most recent), `--price <share price>` (valuation ratios), `--industry "<Damodaran industry>"`, `--json`.

Filings must have inline XBRL (2019 and later). Market data providers are not used; pass `--price` for valuation ratios.

**Not investment advice.** The rating is a rules-based screen of one filing. It ignores price trends, news and management.

MIT license. Source: https://github.com/benjaminsinger18-arch/filing-analyzer
