# Notes for Claude Code

- **npm / CLI releases:** read `cli/RELEASING.md` first. It has the release status and the one-time npm setup that is still open (first publish, trusted publisher, rerun the workflow, Agensi listing).
- The Agensi skill lives in `agensi/`. It runs `npx filing-analyzer@latest`, so publishing the CLI updates the skill.
- Never credit Claude in commits, PRs or docs. Commits use the repo owner's own git identity.
