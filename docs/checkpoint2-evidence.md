# Checkpoint 2 evidence summary

Written 2026-11-23 and updated 2026-12-02 after the first run on the team's Supabase project. From the repository, `git log` and `docs/testing.md`. No number below is estimated.

## Built (in code)

- Accounts: register, sign in and out, pending approval gate, admin approval page.
- Listings: create and edit with a required photo and condition disclosure, item page, browse with search, category and program filters and paging, My Listings, confirmed withdraw. A withdrawn listing stays closed (student decision).
- Purchase requests: one open request per buyer per item (a new one is allowed after a decline or cancel) with a note, a campus meetup place from a configurable list and a time checked on the server in Asia/Manila (future, within 30 days, 07:00 to 20:00). Seller accepts or declines; accepting reserves the item and declines the other pending requests; buyer or seller cancels with a reason; seller marks the handover done and the item becomes sold. Each request keeps the price the buyer saw. Pages: My Requests, Requests Received, request detail.
- Server rules: row level security, and every request change is one database function that locks the listing row first, then re-checks approval, ownership and state.
- Tooling: `npm run setup:check` (is the Supabase project ready), `npm run reset:demo` (development project only), a "Run it in the lab" and a "Day of setup" section in the README.

## Has run

| What | Result (2026-12-02, real Supabase project) |
| --- | --- |
| Typecheck, lint, production build | Passed |
| `npm run test:offline` (in-memory Postgres, 13 migrations, access and request rules) | 166 of 166 passed |
| `npm run setup:check` | Everything in place (after the service-role grant migration) |
| `npm run seed` and `npm run reset:demo` | Ran on the real project: 4 demo accounts, 10 listings, 2 requests, 10 photos |
| `npm test` | 75 of 75 passed, including the 51 Supabase integration tests and the parallel double-accept on two connections (exactly one winner) |
| Two-session main flow on the real project | Passed at 1280 and 360 px; screenshots in `docs/screenshots/` (retaken 2026-12-07 after the move to shadcn/ui) |
| Browser run with stubbed responses at 360 and 1280 px | Request flow and a labels/focus/empty-state pass found no problems. This is a check on scaffolding, not evidence of the real app |

## Has not run

- The backup demo recording.
- Real feedback sessions T01 to T03 and mentor feedback: none received.
- Metrics: completed exchanges, sell-through and unaided task success are all "not yet measurable" or "not measured" (`docs/metrics.md`).

## Commits (Git author on all: maxxNcode)

- 2026-11-12, Phase 0 and 1: 4d2b462, f6aae74, 5ac34df, 0789419, 5436217, 71e4bb5, fc863d2, 6dbee0a, a050284, b187d24, d55df13, ec1c846, a1be134, 8b45030, 0fa221b, c856d18, 2b463fa.
- 2026-11-16, Phase 2: 1bf32c5, 9ffbfab, b6fc8d1, d8912b8, 23ac664, bf4ac61, f21cb61, c4a4633, 2c7763b.
- 2026-11-20, Phase 3: 8db4f43, 9992c4f, 9474536, 471a880, c758d0b, 29d3a1c, b2d79e2, 8ba4980, abc29a0.
- 2026-11-23, Phase 4 part A: e0bc4b5, 57b5194, b3bf61d, and the records commit that adds this file.
- 2026-11-25, UI polish: c4ce464, ec17360, e3abe43, ae343da, 3bd3ae5, a95a089.
- 2026-12-02, Phase 4 part B: 0729fb7, 5dcc0c0, 9425ecd, a8377ea, and the records commit.

Code was drafted with an AI assistant and committed under Mark's identity (disclosed in the README). No commit by Nicholas, Lance or Rene exists yet.

## Open items, in order

1. Record a backup video of the two-session main flow on the real project.
2. Hold real feedback sessions T01 to T03 with consent, and ask the mentor the questions in `docs/contributions.md`.
3. Decide whether a buyer may send a new request after a decline or an expired meetup (`docs/known-issues.md`).
