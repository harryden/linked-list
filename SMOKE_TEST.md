# Pre-deploy smoke test

Manual browser checklist to run against local seed data before any production deploy. Mirrors the flows covered by `e2e/*.spec.ts` but with a real Supabase + LinkedIn OAuth in the loop, so it catches things mocks can't (OAuth provider config, callback URLs, RLS, real-data shape).

Target time: ~10 minutes. If any step fails, file the result before deploying.

## Pre-flight

1. `./scripts/dev-local.sh` — boots local Supabase + Vite. See [DEV.md](DEV.md) if anything bails.
2. Run the seeder once on a clean DB so the codes below resolve:
   ```sh
   npm run db:seed
   ```
3. Open <http://localhost:8080> in a Chrome profile that is **not** already signed in (or use Incognito).

## Test data

Deterministic — `faker.seed(123)` in the seeder produces the same UUIDs every run, so these codes are stable as long as the seed runs against a clean DB:

| Short code | Slug                                      | Event name                       | Organizer       | Attendees | Use for                |
| ---------- | ----------------------------------------- | -------------------------------- | --------------- | --------- | ---------------------- |
| `DAFBD0`   | `programmable-industrial-workshop-5Qn3Td` | Programmable Industrial Workshop | Carole Kassulke | 14        | Join + check-in        |
| `421959`   | `networked-outdoors-dinner-Wugmdq`        | Networked Outdoors Dinner        | Darrin Reichel  | 12        | Roster scrolling       |
| `EADDFB`   | `multi-tiered-clothing-workshop-tX19iW`   | Multi-tiered Clothing Workshop   | Maurice Muller  | 8         | Organizer view + CSV   |
| `96F135`   | `digitized-home-mixer-xnfE2L`             | Digitized Home Mixer             | Maurice Muller  | 7         | Spare / regression bug |

If the codes don't resolve, the seed didn't run against a clean DB. Wipe and re-seed:

```sh
PGPASSWORD=postgres psql -h 127.0.0.1 -p 54322 -U postgres -d postgres \
  -c "TRUNCATE TABLE public.feedback, public.attendances, public.events CASCADE; DELETE FROM public.profiles; DELETE FROM auth.users;"
npm run db:seed
```

---

## 1. Landing page (unauthenticated)

**Action:** Open <http://localhost:8080/>.

**Expected:**

- Hero headline visible.
- "How It Works" section visible somewhere on the page.
- A sign-in CTA in the hero (link/button that leads to `/auth`).
- Browser tab title contains "Linked List".
- View source / inspector shows exactly **one** `<h1>` on the page.

**Pass:** all five expected items are visible/correct. **Fail:** any missing.

## 2. 404 page

**Action:** Navigate to <http://localhost:8080/this-route-does-not-exist>.

**Expected:**

- A 404 heading.
- A short "page not found" subtitle.
- A link back to home; clicking it lands on `/`.

**Pass:** heading + subtitle visible, link navigates to `/`. **Fail:** redirect loop, blank page, or link points elsewhere.

## 3. Auth gate redirect

**Action:** While signed out, navigate to <http://localhost:8080/dashboard>.

**Expected:**

- URL becomes `/auth?next=%2Fdashboard` (the encoded `?next=/dashboard`).
- Sign-in card renders with the LinkedIn button.

**Pass:** URL has the `next` param and sign-in card renders. **Fail:** dashboard renders unauthenticated, or `next` param is missing.

## 4. Sign-in card

**Action:** Open <http://localhost:8080/auth> directly.

**Expected:**

- Heading: "Pick up where you left off."
- A LinkedIn sign-in button in its idle state (not spinning).
- Info section describing what data LinkedIn access requires.
- A "back to home" link/icon with `href="/"`.

**Pass:** all four elements present. **Fail:** button stuck spinning, missing copy, or back link broken.

## 5. LinkedIn OAuth round-trip

**Action:** Click the LinkedIn sign-in button from step 4.

**Expected:**

1. Browser navigates to `linkedin.com`'s OAuth authorize page. **Confirm the LinkedIn page shows the app name "LinkedList" and lists scopes (email, profile).**
2. Authorize the app on LinkedIn.
3. Browser is redirected through Supabase's callback (`127.0.0.1:54321/auth/v1/callback` locally), then to `http://localhost:8080/auth/callback?next=%2F` (or whatever `next` was set to).
4. Final URL is `/` (or the `next` target), **and** the dashboard header / nav shows that you're signed in (your LinkedIn name/avatar).

**Pass:** lands on the app authenticated, no error toasts. **Fail:** LinkedIn rejects the redirect URI (config mismatch), Supabase callback errors, or app shows "not signed in" after the callback.

> Note: if LinkedIn shows a `redirect_uri does not match` error, the LinkedIn developer portal is missing `http://127.0.0.1:54321/auth/v1/callback`. See [DEV.md](DEV.md) for the troubleshooting block.

## 6. Dashboard persistence

**Action:** Sign in (step 5), then go to <http://localhost:8080/dashboard>.

**Expected:**

- The page lists events. (You're a fresh test user, so most likely empty unless you've created/joined.)
- Hard-reload (Cmd+R). You stay on `/dashboard` and the list re-renders the same way (no redirect to `/auth`).

**Pass:** session survives reload. **Fail:** reload bounces you to sign-in.

## 7. Create event

**Action:** Click "Create event" (or go to <http://localhost:8080/create-event>). Fill in:

- Name: `Smoke Test Event`
- Date: pick the 15th of the current visible month from the calendar
- Start time: `18:00`
- End time: `20:00`
- Location: `Gothenburg, Sweden`

Submit.

**Expected:**

- URL changes to `/event-success/smoke-test-event-<random>`.
- Page shows `EVENT CREATED · …` banner and the event name.

**Pass:** redirect + success banner. **Fail:** form errors, stays on `/create-event`, or success page 404s.

## 8. Join event via short code

**Action:** Sign out, sign back in as a new LinkedIn test account (or use Incognito to skip), then navigate to <http://localhost:8080/join-event>. Enter code `DAFBD0` and submit.

**Expected:**

- You're taken to `/event/programmable-industrial-workshop-5Qn3Td`.
- Event name "Programmable Industrial Workshop" visible.

**Pass:** lands on the right event page. **Fail:** "event not found" toast, or wrong slug.

## 9. Event check-in + roster

**Action:** From step 8 (or directly: <http://localhost:8080/event/programmable-industrial-workshop-5Qn3Td>) as a signed-in user who is _not_ already checked in to that event. Click the check-in button.

**Expected:**

- Check-in success banner appears.
- Your own name shows in the roster with a `(you)` marker.
- Existing attendee names from the seed are also present (~14 names for this event).

**Pass:** banner + your row + seed rows all visible. **Fail:** button errors, roster doesn't refresh, or your row is missing.

## 10. Organizer view + CSV export

This needs the organizer of one of the seeded events. The seeder doesn't sign you in as an organizer automatically — to test this, **either** sign in as Maurice Muller by inserting an auth.identity that links to his profile UUID (advanced), **or** create a new event yourself (step 7), have a second signed-in account check in to it (so `attendeeRecords.length > 0`), then return to that event as the organizer. The "Export CSV" menu item only appears when the event has at least one attendee.

**Action:** Open the event you organize (or `/event/multi-tiered-clothing-workshop-tX19iW` if you've manually claimed organizer access). Open the options menu (three-dots or similar) and click "Export CSV".

**Expected:**

- Browser downloads a file named `<event-name>-attendees.csv` where `<event-name>` is the event name with non-alphanumeric chars replaced by `_` and lowercased (see `src/lib/export.ts:65`). For Multi-tiered Clothing Workshop that's `multi_tiered_clothing_workshop-attendees.csv`.
- Toast confirms the export.
- Opening the CSV in a text editor shows the header row `Name,Headline,LinkedIn URL,Check-in Date` followed by one row per attendee.

**Pass:** file downloads, toast shows, CSV non-empty. **Fail:** menu item missing, download errors, or CSV is empty / malformed.

---

## When something fails

1. Screenshot the page + the browser console (Cmd+Opt+J).
2. Capture the network tab for any 4xx/5xx around the failure.
3. Run `supabase logs` for the relevant service if it's a Supabase-side failure.
4. Open a GitHub issue with: which step failed, what you saw, screenshots, browser+OS. Block the deploy until fixed.

## Maintenance

- When the seeder changes (`supabase/seed-data.ts`), re-run on a fresh DB and update the test data table at the top of this doc with any new codes/slugs.
- When `e2e/critical-flows.spec.ts` adds a new flow, mirror it here. The e2e suite is the source of truth for what the app _should_ do; this doc is the human-runnable form.
