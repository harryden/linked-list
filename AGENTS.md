# Agent Instructions

All AI agents must follow the shared process in `WORKFLOW.md`.

## Secrets policy

- Never read, print, copy, summarize, or modify `.env`, `.env.local`, or any `.env.*` file (except `.env.example`)
- `.env.example` is the only allowed `.env*` file to reference — use it for variable names only
- Never add real credentials to code, tests, logs, commits, or PR descriptions
- OAuth client secrets must remain server-side only
- Use mocked OAuth responses in tests unless explicitly instructed otherwise
- Secrets are managed via 1Password CLI. Run the app locally with `op run --env-file=.env.local` and store secrets as `op://vault/item/field` references in `.env.local` — never as plaintext.

## Required Reading

- `WORKFLOW.md` for GitHub workflow and merge rules.
- `CONTRIBUTING.md` for contributor-facing summary rules.
- `CLAUDE.md` for additional working notes on this project.
- `DEFINITION_OF_DONE.md` and `QA_CHECKLIST.md` before marking work complete.
- `PROJECT_CONTEXT.md` for architecture and product context.
