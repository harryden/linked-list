See `WORKFLOW.md` for shared GitHub workflow, PR signaling, review assignment, and merge rules. See `CLAUDE.md` for additional AI agent guidelines.

## Secrets policy

- Never read, print, copy, summarize, or modify `.env`, `.env.local`, or any `.env.*` file (except `.env.example`)
- `.env.example` is the only allowed `.env*` file to reference — use it for variable names only
- Never add real credentials to code, tests, logs, commits, or PR descriptions
- OAuth client secrets must remain server-side only
- Use mocked OAuth responses in tests unless explicitly instructed otherwise

## AI Agent Mandates

- **Always Sign Commits**: Use GPG signing for every commit to ensure authenticity and maintain verified status in GitHub.

## AI Review Assignment

- Use `./scripts/next-ai-review.sh gemini` to find the next open PR Gemini can review.
- Use `./scripts/next-ai-review.sh gemini --claim` before starting review work.
- Do not self-review Gemini-authored PRs unless the user explicitly asks for a self-audit.

## Efficiency Mandates

- **Silent Execution:** All shell commands (`npm run test`, etc.) MUST be run in silent mode (redirecting success output to /dev/null). If a command fails, output the error logs immediately for debugging.
- **Summary-Only Reporting:** For all successful tool executions, provide only a one-sentence summary. Avoid pasting long logs or file contents unless strictly necessary for the user's review.
- **Token-Efficient Interaction:** Minimize context usage by strictly avoiding unnecessary file reads and repetitive data in responses.
