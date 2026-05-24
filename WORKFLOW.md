# Workflow

This file is the shared source of truth for GitHub workflow on this project.

## Branches and Commits

- Never commit directly to `main`.
- Branch from latest `main` using `feature/<name>` or `chore/<name>`.
- Rebase on `main` before opening a PR.
- Keep each PR atomic and ideally exactly one commit.
- Use imperative commit messages with a capital first letter: `Add event filters`.
- Do not use type prefixes such as `fix:`, `feat:`, or `chore:`.
- Use signed commits when available.

## Pull Requests

- Use `.github/pull_request_template.md`.
- PR descriptions must not be empty.
- PR descriptions must summarize the git diff and relevant test results.
- PR titles should use `[feature/<name>] Brief description` for feature branches and `[chore] Brief description` otherwise.
- **One PR per issue**: Each PR must address exactly one issue.
- **Link issues**: Use "Fixes #123" in the PR body to link and automatically close the issue.
- Every PR must pass independently without depending on another open PR.
- Merge commits only. Do not squash merge or rebase merge on GitHub.
- At least one approving review is required.
- Wait for Copilot review before merge.
- Reply to every individual review thread before merge. Do not replace threaded replies with a top-level summary comment.

## Required Engineering Standards

- SVG icons and inline SVGs must use `currentColor` for strokes/fills unless there is a documented product reason to hard-code a color.
- Navigation or auth redirect targets must be validated with `isSafeRedirect` from `src/lib/utils.ts`.
- Do not leave `console.log`, debug code, or commented-out code in PRs.
- Add or update tests when behavior changes.
- If Husky hooks fail only because the local Node version does not match the repo/CI version, `--no-verify` is allowed as a temporary bypass. The PR description must mention the bypass and include the validation command results run manually.

