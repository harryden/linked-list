# Contributing

`WORKFLOW.md` is the source of truth for GitHub workflow, AI PR signaling, and review assignment. This file is the short contributor checklist.

## Team

- Harry Denell (@harryden)
- Teodor (@TeodorDenell)

## Branching

- Prefix: `feature/<name>` or `chore/<name>`
- Branch from latest `main`
- Rebase on `main` before opening PR

## Commits

- Imperative mood: "Add X", "Fix Y"
- No type prefixes (`fix:`, `feat:`)
- **Ideally exactly one commit per PR.**
- Squash fixups before opening PR

## Before PR

- Rebased, no conflicts
- CI green (lint, typecheck, test, build)
- Docs updated if behavior changed
- PR description is filled out, summarizes the git diff, and includes relevant test results
- Agent-authored PRs include AI metadata and labels from `WORKFLOW.md`

## Review & Merge

- At least 1 approving review required
- Merge commits only; no squash on GitHub
- No direct pushes to `main`
