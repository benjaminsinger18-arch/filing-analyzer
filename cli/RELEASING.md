# Releasing the CLI to npm

The `filing-analyzer` npm package is the command-line version of this app (`cli/`). The Agensi skill in `agensi/` runs `npx filing-analyzer@latest`, so whatever is published to npm is what skill users get.

## Status (2026-12-11)

- [x] CLI written and tested (`cli/src/main.ts`), committed and pushed.
- [x] Release workflow added: `.github/workflows/cli-release.yml`.
- [x] **First publish to npm.** 0.1.0 published by hand on 2026-12-11.
- [x] **Trusted publisher on npmjs.com.** Set 2026-12-11 (GitHub Actions, `cli-release.yml`, npm publish allowed). The workflow published 0.1.2 with provenance (run 48813769604).
- [x] **Agensi listing.** Submitted for review 2026-12-11 ("SEC Filing Analyzer: 10-K and 10-Q Health Check", Free). Demo = real Costco run.

The first workflow run (run 48673848946, before setup) failed at the Publish step with `E404 ... filing-analyzer@0.1.1 could not be found or you do not have permission`. That is expected: npm only lets GitHub Actions publish a package that already exists and trusts this repo.

## One-time setup (done 2026-12-11; kept for reference)

npm account: `bensinger18` (2FA with a security key / Touch ID or Windows Hello).

1. **Log in to npm** in a real terminal (PowerShell, Windows Terminal or macOS Terminal; not a tool that runs commands without a terminal, because the login waits for a browser step):
   ```sh
   npm login
   ```
   It prints a link and opens the browser. Approve with the security key. Check with `npm whoami` (should print `bensinger18`).

2. **Publish the first version (0.1.0) by hand** from the repo root:
   ```sh
   npm ci
   npm run cli:build
   cd cli
   cp ../LICENSE .        # PowerShell: Copy-Item ..\LICENSE .
   npm publish --access public
   ```
   Then delete the copied `cli/LICENSE` (it is not committed). Check: `npx filing-analyzer@latest --version` prints `0.1.0`.

3. **Let GitHub Actions publish from now on.** On npmjs.com: package `filing-analyzer` → Settings → Trusted Publisher → GitHub Actions:
   - Organization or user: `benjaminsinger18-arch`
   - Repository: `filing-analyzer`
   - Workflow filename: `cli-release.yml`
   - Environment: leave empty
   - Make sure publishing is allowed (for Potluck the first run failed until "Allow npm publish" was ticked).

4. **Rerun the release workflow** so the Action publishes:
   ```sh
   gh workflow run cli-release.yml
   ```
   (or GitHub → Actions → Release CLI to npm → Run workflow). It should end green and publish `0.1.<run number>` with provenance.

5. **Submit the Agensi skill** at agensi.io/dashboard/submit: upload a ZIP of `agensi/filing-analyzer-skill/` (SKILL.md at the ZIP root) and `agensi/logo-512.png`, pricing Free. Replace Agensi's auto-written demo with a real `analyze` run and read its FAQ for mistakes (it made some up for the other listings). No links in the listing text (Agensi rule).

## After setup: how updates work

- Any push to `main` that changes `src/lib/**`, `src/modules/**`, `src/data/industry-*.json` or `cli/**` (not its .md docs) publishes a new version automatically: `0.1.<run number>`. The nightly nuclear data commits do not trigger it.
- Skill users get it on their next run (`@latest`). Nothing to re-upload on Agensi.
- Only changes to `agensi/filing-analyzer-skill/SKILL.md` need a new ZIP uploaded on Agensi.
- To bump the minor version, change `version` in `cli/package.json` (e.g. `0.2.0`); the workflow keeps major.minor and replaces the patch.

## Testing locally

```sh
npm run cli:build
export SEC_USER_AGENT="Your Name you@example.com"   # PowerShell: $env:SEC_USER_AGENT="Your Name you@example.com"
node cli/dist/filing-analyzer.mjs analyze AAPL
```

SEC refuses requests without a name and email in the User-Agent. The web app reads the same `SEC_USER_AGENT` from `.env.local`.
