<p><img src="docs/brand/logo-wordmark.png" alt="CampusBid" width="360"></p>

# CampusBid

CampusBid by Ctrl+Alt Build is a responsive web application where University of Cebu Main Campus students from every program bid on, buy and sell secondhand school items (books and modules, calculators, lab and drafting tools, uniforms, art supplies, nursing kits, project kits). A seller lists an item for bidding (starting bid, minimum raise, end time) or at a fixed price. When bidding ends, the seller accepts the highest bid and the two meet on campus. Payment and handover happen in person, outside the app. Bidding was added on 2026-12-07 at the student's request; see `docs/scope.md`.

**Live app: https://campusbid-liart.vercel.app** (the team's Supabase project; sign in with a demo account below, or register and wait for an admin to approve you).

Team: Mark Froilan Lendio (leader), John Nicholas De La Calzada, Rene James Aleonar, Lance Busico. BSIT 4C, Lean Startup Methodology / IT-FRELEAN. Faculty mentor: Christian Barral.

## Run it in the lab

Needs Node.js 20.19 or newer (22.12+ also works; the project was built on Node 26) and git.

```sh
git clone https://github.com/maxxNcode/campusbid.git
cd campusbid
npm install
npm run test:offline   # 170 access-rule checks on an in-memory database plus the demo store tests; no Supabase, no .env
npm run dev            # then open http://localhost:5173
```

`npm run test:offline` needs no database or internet after `npm install`. Without a `.env`, `npm run dev` shows a short "not connected to a database yet" page instead of the sign-in screen; to click through the app without a database, use `npm run demo` (below). Signing in needs a `.env` with only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from the team's Supabase project (copy `.env.example`; the other values are for the seed and tests). The project exists and is set up (2026-12-02); ask the team for the two values, never commit them. The demo accounts below sign in with the team's demo password.

If the lab machine has no Node.js at all, open the live app above in a browser instead: it is the same build on the same project.

### Offline demo mode (no database, no internet)

```sh
npm install
npm run demo           # then open http://localhost:5173
```

`npm run demo` starts the same app with `.env.demo` (`VITE_DEMO_MODE=true`, no keys). Only the data layer changes: the functions in `src/lib/` call a store kept in this browser's localStorage (`src/lib/demo/`) instead of Supabase. Every page shows a yellow banner: "Offline demo mode: data is saved only in this browser, not in the CampusBid database." The banner also has an account switcher and a "Reset demo data" button.

- Accounts: `admin@example.test`, `seller@example.test`, `buyer@example.test`, `pending@example.test` (listed on the sign-in page in demo mode only). Any password works.
- Seller and buyer at once: use two tabs of the same browser (each tab keeps its own sign-in, the data is shared), or the account switcher. A private window or a second browser profile has separate storage and does **not** see the same data, so it is not supported in demo mode.
- The data starts from the same fictional accounts, listings and demo photos as `npm run seed`. Uploaded photos are kept as data URLs.

Demo mode is a backup for when there is no internet or database. It is **not** evidence: never use demo mode screenshots for Checkpoint 2 or the final report. What the demo store does not mirror:

- Sign-in is not real: any password works for an account in the store, and the store keeps no passwords.
- The access rules, the request rules and the bidding rules are rewritten in TypeScript (`src/lib/demo/store.ts`) from the migrations. Only the offline SQL checks and the Supabase tests check the real rules; the demo store has its own unit tests (`tests/demo-store.test.ts`, `tests/demo-bids.test.ts`, run by `npm run test:offline`).
- No locking: two tabs that act at the same moment are not serialised like `FOR UPDATE` in Postgres. A tab reads the other tab's changes on its next action or reload.
- Photos are scaled to at most 800 px and kept as data URLs in localStorage (about 5 MB in total per browser), not in the private bucket with signed links.
- No email confirmation, no Supabase Storage limits, no database triggers beyond what the store sets itself (status, times, reviewer).

## Current status

Phases 1 to 3 of the build (accounts and approval, listings, then purchase requests with meetups) are implemented. The screens use shadcn/ui (Radix primitives styled with Tailwind CSS 4); `docs/design.md` explains the palette, type, components and the reasons. See `docs/progress.md` for the dated log and `docs/scope.md` for feature status.

What works now:

- Registration, sign in and sign out with email and password (Supabase Auth).
- New accounts start as pending. Pending and rejected users see a status page and cannot browse.
- An admin-only page lists pending applicants and approves or rejects them, recording who reviewed and when. A rejection needs a reason, which the applicant sees; a rejected applicant can correct their details and apply again.
- Password reset by email ("Forgot password?" on sign-in, Supabase's built-in mailer, about 2 emails an hour; see `docs/known-issues.md`).
- My account: an approved member can change program and year level. The name stays as an admin approved it.
- Database tables, Row Level Security and the admin review function (`supabase/migrations/`).
- Approved members can list an item with a photo, price in pesos, condition, known defects, model or edition and included or missing parts, and edit it while it is available.
- Browse: keyword search, category and program filters, newest first, 12 per page, with empty states. Only available items show unless "Also show reserved items" is ticked.
- Item details page with the seller's name. Buyers send a purchase request (one open request per item; a new one is allowed after a decline or cancel) with a note, a campus meetup place and a time.
- My Listings with Available, Reserved, Sold and Withdrawn filters, and a Withdraw that asks for confirmation and keeps request history.
- Photos are stored in a private bucket that only approved members can read; uploads get generated names and must be JPEG, PNG or WebP up to 5 MB.
- A seed script for categories, fictional demo accounts and ten demo listings.

## Stack and versions

The Checkpoint 1 plan proposed Laravel, Blade and MySQL. On 2026-11-09 the team switched to React, TypeScript and Supabase (see `docs/progress.md`).

| Tool | Version used |
| --- | --- |
| Node.js | 26.7.0 (Vite 8 needs `^20.19.0` or `>=22.12.0`) |
| npm | 11.19.0 |
| Vite | 8.3.8 |
| React / React DOM | 19.3.1 |
| TypeScript | 7.0.2 |
| React Router | 8.5.1 |
| @supabase/supabase-js | 2.119.0 |
| Tailwind CSS | 4.3.5 |
| shadcn/ui components on radix-ui | radix-ui 1.8.2 |
| Vitest | 5.1.0 |
| oxlint | 1.93.0 |

Exact dependency versions are locked in `package-lock.json`.

## Setup

1. **Create a Supabase project** (free plan) for CampusBid only.
2. **Apply the migrations** in filename order. Either paste each file from `supabase/migrations/` into the Supabase SQL Editor and run it, or use the Supabase CLI:
   ```sh
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
3. **Turn off email confirmation:** Authentication > Sign In / Providers > Email > turn off "Confirm email". The `example.test` demo addresses cannot receive mail, and student status is checked separately by an admin.
4. **Create `.env`:**
   ```sh
   cp .env.example .env
   ```
   Fill in the project URL, anon (publishable) key and service-role key from Project Settings > API, and pick a local demo password. For a development project, uncomment `CAMPUSBID_ENVIRONMENT=development`: the seed script refuses to run unless it is set to exactly `development`. Never set it for a project that holds real users. The service-role key is used only by `scripts/` and `tests/`; it must never get a `VITE_` prefix or appear in browser code. Never commit `.env`.
5. **Install and seed:**
   ```sh
   npm install
   npm run seed
   ```
6. **Run the app:**
   ```sh
   npm run dev
   ```
   Open http://localhost:5173.

### Day of setup (checklist)

1. Create the free Supabase project (CampusBid only).
2. Apply every file in `supabase/migrations/` in order (SQL Editor, or `npx supabase db push`). Do not skip `20261202090000_grant_service_role_table_access.sql`: Supabase projects created since late 2026 no longer grant the tables to `service_role` by default, and without it `setup:check`, the seed and the tests fail with "permission denied for table profiles".
3. Turn off "Confirm email" (Authentication > Sign In / Providers > Email).
4. `cp .env.example .env` and fill in the URL, anon key, service-role key (the newer `sb_publishable_` and `sb_secret_` keys work too), a demo password and `CAMPUSBID_ENVIRONMENT=development` (development project only).
5. `npm install`, then `npm run setup:check`. It reads `.env` and lists anything missing: tables, functions, the `listing-photos` bucket (private, 5 MB, JPEG/PNG/WebP), "Confirm email" and the demo settings. It never prints your keys. Fix what it lists and run it again until it says everything is in place.
6. `npm run seed`, then `npm test` (the Supabase tests stop being skipped), then `npm run dev`.

Before a demo, `npm run reset:demo` puts the demo data back to its starting state. It deletes only the `@example.test` accounts' listings, requests (including ones they sent to others) and photos, then runs the seed. It refuses to run unless `CAMPUSBID_ENVIRONMENT=development`, so it cannot touch a project that holds real users.

### Demo accounts

`npm run seed` creates these fictional accounts, and they also sign in on the live app. All use one demo password (`DEMO_ACCOUNT_PASSWORD` in `.env`). The password is not in this repository; the team leader has it. They are demo data: exclude every `@example.test` account from pilot metrics, and do not create them on a project that holds real users (the seed refuses to run unless `CAMPUSBID_ENVIRONMENT=development`).

| Email | Name | Role |
| --- | --- | --- |
| admin@example.test | Rosa Villanueva | Admin, approved |
| seller@example.test | Paolo Santos | Approved student (BS IT, Year 4) |
| buyer@example.test | Carla Mendoza | Approved student (BS CE, Year 1) |
| pending@example.test | Miguel Tan | Pending applicant (BS ME, Year 3) |

Running the seed again resets these accounts, including putting the pending applicant back to pending, and replaces the demo listings.

### Demo listings

The seed adds ten fictional listings from the seller and buyer accounts: seven available, two sold (each with a completed request from the buyer) and one withdrawn. Their photos in `scripts/seed-photos/` are licensed stock photos of each item type (credits in `docs/photo-credits.md`), captioned "Demo listing. Stock photo, not the seller's item." They are not the sellers' items and are not pilot results.

### Regenerating database types

`src/types/database.ts` follows the shape of Supabase's generated types. After changing a migration, regenerate it:

```sh
npx supabase gen types typescript --project-id <your-project-ref> > src/types/database.ts
```

Then re-add the short type aliases at the bottom of the file. The current file was generated from the team's project on 2026-12-02.

## Checks

```sh
npm run typecheck   # TypeScript, app and scripts/tests
npm run lint        # oxlint
npm run build       # production build
npm test            # integration tests against the Supabase project in .env
npm run test:offline  # SQL access checks on a local in-memory Postgres (no project needed)
npm run setup:check # after .env exists: is the Supabase project ready?
npm run reset:demo  # development project only: reset the demo data
```

`npm test` signs in as the seeded users and calls the real project, so run `npm run seed` first. Without a configured `.env` the tests are reported as skipped. Results so far are in `docs/testing.md`.

## Main flow

Demo flow (the five-minute script is in `docs/demo-plan.md`): a seller lists an item with a photo and details, a buyer finds it and sends a purchase request with a proposed campus meetup, the seller accepts (the listing becomes reserved), and after the handover the seller marks it completed (the listing becomes sold). Accounts, approval, listings and the full request flow exist. In the two-browser demo, buyer@example.test sends a request, seller@example.test accepts it under Requests Received, and marks the handover done.

## Known limitations

- Chat (added 2026-12-11) is plain text between the buyer and seller of an accepted request. There are no push or email notifications; unread badges show inside the app. A chat becomes read-only when the request is completed, cancelled or declined.

See `docs/known-issues.md`. The seed, the 51 integration tests (including the two-buyer race) and the two-session main flow passed on the team's Supabase project on 2026-12-02, and the full flow passed on the live app on 2026-12-07; screenshots are in `docs/screenshots/`. Password reset uses Supabase's built-in mailer, which is rate-limited and not meant for real members' inboxes; add a custom SMTP sender before relying on it. Members cannot change their own name.

## Deployment

The live app is a static build on Vercel (project `campusbid`, `vercel.json` sends every path to `index.html` so deep links work). Vercel holds only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (the publishable key). The service-role key, access token and database password stay in the local `.env` and are never put on Vercel. The Supabase Auth site URL is the live URL, and the redirect allow-list has the live URL and `http://localhost:5173`. Redeploy with `vercel --prod` from the project folder.

## Credits

- [React](https://react.dev/), [Vite](https://vite.dev/), [TypeScript](https://www.typescriptlang.org/), [React Router](https://reactrouter.com/)
- [Supabase](https://supabase.com/) (Postgres, Auth, Storage) and `@supabase/supabase-js`
- [shadcn/ui](https://ui.shadcn.com/), [Radix UI](https://www.radix-ui.com/), [Tailwind CSS](https://tailwindcss.com/) and [lucide](https://lucide.dev/) icons, MIT License; the [Geist](https://vercel.com/font) font, SIL Open Font License
- Demo listing photos from [Unsplash](https://unsplash.com/), Unsplash License (see `docs/photo-credits.md`)
- [Vitest](https://vitest.dev/) and [oxlint](https://oxc.rs/)
- Project scaffold from `create-vite` (react-ts template), with its sample content removed

## Development tools and acknowledgments

AI tools were used during development and are disclosed here as required by the course:

- **Claude Code (Anthropic):** drafted the project setup, database migrations, access rules, React screens, seed script, tests and documentation from the team's written specification, under the team's review.
- **ChatGPT (OpenAI):** used by the team for planning, as a project-management aid and to review progress.

The team is responsible for reviewing, testing and explaining all code in this repository.
