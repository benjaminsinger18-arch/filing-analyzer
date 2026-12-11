---
name: SEC Filing Analyzer (10-K and 10-Q Health Check)
description: Analyzes any US public company's 10-K or 10-Q straight from SEC EDGAR with the open-source filing-analyzer tool. Gives every key ratio with its formula, Piotroski F-score, Altman Z-score, an industry comparison and a transparent 0-100 screening rating. Free, no API key. Not investment advice.
summary: Get a plain-English health check of any public company from its latest SEC filing: key ratios, red flags, how it compares to its industry, and a 0-100 score with the math shown.
version: 1.0.0
tags: [sec, 10-k, 10-q, financial analysis, financial ratios, piotroski, altman z-score, stocks, edgar, due diligence]
use_cases:
  - Check a company's financial health from its latest annual report
  - Compare two companies side by side
  - See how a company's margins and debt stack up against its industry
  - Track how a company changed over the last few years
---

# SEC Filing Analyzer

Use this skill when the user wants to understand a US public company's financial health from its SEC filings: "how healthy is Apple's balance sheet", "analyze Nvidia's latest 10-K", "compare Costco and Walmart", "is this company in trouble".

All numbers come from the open-source `filing-analyzer` command-line tool, run with `npx filing-analyzer@latest`. It downloads the filing from SEC EDGAR, reads the inline-XBRL figures, computes every ratio with its formula, and scores the filing on a fixed rubric. You explain the result; you never make up a number.

## Requirements

- Node.js 20 or newer (`node --version`). If it's missing, tell the user to install Node.js from its official site and stop.
- **SEC contact.** SEC requires a name and email in every request. Ask the user once: "SEC requires a name and email with each request. What should I use?" Then prefix every command with `SEC_USER_AGENT="<Name> <email>"`. It goes only to sec.gov. Don't save it anywhere else. A saved `.htm` filing works offline without it.

## Workflow

1. **Find the company.** If you aren't sure of the ticker:
   ```sh
   SEC_USER_AGENT="..." npx -y filing-analyzer@latest search "<company name>"
   ```
2. **Pick the filing.** Default to the latest 10-K (annual). Use `--form 10-Q` for the latest quarter. To see what's available:
   ```sh
   SEC_USER_AGENT="..." npx -y filing-analyzer@latest filings <TICKER> --form 10-K
   ```
3. **Analyze.**
   ```sh
   SEC_USER_AGENT="..." npx -y filing-analyzer@latest analyze <TICKER> [--form 10-Q] [--nth 2] [--price 187.50] [--industry "<name>"]
   ```
   - `--nth 2` picks the second most recent filing of that form (for year-over-year or trend questions, run `--nth 1` to `--nth 5`).
   - `--price` adds valuation ratios (P/E, P/B, EV/sales, yields). Only pass a price the user gave you or one you looked up, and say where it came from and its date.
   - `--industry` overrides the matched Damodaran industry. A wrong name prints close matches.
   - It also takes a sec.gov filing URL or a saved `.htm` file in place of the ticker.
   - Add `--json` when you need exact values to compute something.
4. **Report** (see below). Don't paste the whole tool output.

## How to read the output

- **Screening rating (0-100):** each rubric metric maps to a 0-100 score from fixed thresholds, each category averages its metrics, and the composite averages the categories. 75+ Strong, 60+ Solid, 45+ Mixed, below that Weak. Banks get a bank rubric (returns, efficiency, capital, credit losses, growth). "Vs. industry" scores each comparable ratio 100 if favorable, 65 on par, 25 unfavorable.
- **Piotroski F-score (0-9):** nine pass/fail tests of profitability, leverage, liquidity and efficiency. 8-9 is strong, 0-3 is weak.
- **Altman Z'' score:** distress test. Above 2.6 is the safe zone, 1.1-2.6 the grey zone, below 1.1 distress.
- **Annualized:** on a 10-Q, ratios marked annualized scale one quarter to a year, so seasonal businesses can swing.
- **Prior period:** the same ratio for the prior fiscal year (10-K) or the same quarter a year earlier (10-Q).
- **Industry:** Damodaran US industry averages (as of the date shown). "Favorable" means better than the industry average in the good direction for that ratio.

## Report format

1. **One line:** company, filing, rating and tier, e.g. "Apple's FY2026 10-K scores 87/100 (Strong)."
2. **Strengths and watch items:** 3-5 bullets each from the Observations and the ratios, with the number and what it means in plain words ("Current ratio 1.02: current assets barely cover bills due within a year").
3. **A short table** of the 6-10 ratios that matter most for the question, with prior period and industry where shown.
4. **Caveats:** anything flagged n/a, annualized quarters, bank rubric, and missing valuation ratios when no price was given.
5. End with: "This is a rules-based screen of one filing, not investment advice."

To **compare companies**, run `analyze` for each and put the same ratios side by side. For a **trend**, run `--nth 1` to `--nth 5` on the 10-K and show how each key ratio moved.

## Rules

- Every number you report comes from the tool output. If a ratio is n/a, say so; don't estimate it.
- Never tell the user to buy, sell or hold. Describe financial health only.
- Filings before 2019 have no inline XBRL and are not supported; say so if the tool reports it.
- If a request is refused by SEC (403), the SEC_USER_AGENT is missing or has no email. Ask the user for it again.
