# Agent Instructions

All AI agents must follow the shared process in `WORKFLOW.md`.

## Secrets policy

- Never read, print, copy, summarize, or modify `.env`, `.env.local`, or any `.env.*` file (except `.env.example`)
- `.env.example` is the only allowed `.env*` file to reference — use it for variable names only
- Never add real credentials to code, tests, logs, commits, or PR descriptions
- OAuth client secrets must remain server-side only
- Use mocked OAuth responses in tests unless explicitly instructed otherwise

## Required Reading

- `WORKFLOW.md` for GitHub workflow, PR signaling, review assignment, and merge rules.
- `CONTRIBUTING.md` for contributor-facing summary rules.
- `DEFINITION_OF_DONE.md` and `QA_CHECKLIST.md` before marking work complete.
- `PROJECT_CONTEXT.md` for architecture and product context.

## Agent Review Assignment

Use `./scripts/next-ai-review.sh <codex|claude|gemini>` to find reviewable PRs. Use `--claim` before starting review work so another agent does not duplicate the same review.

Do not review PRs authored by your same agent identity unless the user explicitly asks for a self-audit.
