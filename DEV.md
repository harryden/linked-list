# Local Development

`./scripts/dev-local.sh` is the single command for spinning up a fully working local environment. It boots local Supabase against your 1Password-backed OAuth credentials, rewrites `.env.local` with the matching URL/keys, and starts the Vite dev server.

## Prerequisites

Install once:

- **Docker Desktop** — Supabase local runs in containers. Must be running before you start.
- **Supabase CLI** — `brew install supabase/tap/supabase`
- **1Password CLI** — `brew install --cask 1password-cli`. Either run `eval $(op signin)` in your shell each session, or enable desktop-app integration under 1Password → Settings → Developer (recommended).
- **Node + npm** — match the version in `.nvmrc` if present.
- **jq** — `brew install jq`
- **lsof** — preinstalled on macOS; on Linux use your package manager (e.g. `apt install lsof`). Used to detect when the Vite port is occupied.

Repo setup:

- `cp .env.example .env.local` and populate the op:// references for any OAuth providers you need locally (see `.env.example` for the variable list). LinkedIn refs point at the _linked-list LinkedIn OAuth API Credential_ item in your Personal vault.

## Single-command startup

```sh
./scripts/dev-local.sh
```

On every run, the script:

1. Verifies required CLIs are installed and that 1Password can reach your vaults.
2. **Stops any running local Supabase stack and starts a fresh one** with op-resolved env vars, so credential changes always take effect.
3. Reads the local Supabase URL, anon key, and service role key.
4. Rewrites the three `VITE_PUBLIC_*` lines in `.env.local` (port derived from `vite.config.ts`). Other lines are left untouched.
5. Runs `npm run db:seed` if defined (currently no-op; see [Known gaps](#known-gaps)).
6. Fails fast if the Vite port is already in use, otherwise starts the dev server.

When it finishes, open the URL Vite prints (currently <http://localhost:8080>).

## Stopping

`Ctrl+C` the script. Supabase containers keep running in the background — that's fine, the next run will reset them.

To fully stop and free resources: `supabase stop`.

## Switching back to the remote Supabase

```sh
mv .env.local.remote-backup .env.local
supabase stop   # optional
```

The remote backup is created automatically on the first local run.

## Troubleshooting

**"1Password CLI cannot reach your vaults"** — `eval $(op signin)` in your shell, or enable desktop-app integration in 1Password → Developer settings.

**"'supabase start' failed. Is Docker running?"** — Start Docker Desktop and re-run.

**"port 8080 is already in use"** — A previous Vite session is still alive. Find and kill it: `lsof -nP -iTCP:8080 -sTCP:LISTEN -t | xargs kill`.

**LinkedIn (or other OAuth) signin redirects to a refused port** — The redirect target is `VITE_PUBLIC_URL` from `.env.local`, which the script writes based on `vite.config.ts`. If you changed the Vite port, re-run the script so the env file matches.

**OAuth provider behaves like it's disabled even though it's enabled in `supabase/config.toml`** — Supabase only reads the `env(VAR)` interpolations at boot. If you change credentials in `.env.local` (or change the op:// references), the script's stop+start cycle will reload them.

## Known gaps

- **No DB seeding yet.** The script's seed step is gated on a `db:seed` npm script which doesn't exist. Tracked as a follow-up (the local DB starts empty after `supabase start`).

## Architecture notes

- OAuth secrets live in 1Password. `.env.local` only holds op:// _references_; never paste real credentials in.
- `op run --env-file=.env.local` resolves those references and injects the real values into the child process environment. Supabase then picks them up via `env(VAR)` interpolation in `supabase/config.toml`.
- `.env.local` is rewritten on every run for the three `VITE_PUBLIC_*` lines only. Everything else (notably your op:// refs) is preserved.
