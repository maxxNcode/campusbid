# Progress log

Actual dated development sessions. Times are Asia/Manila (UTC+8).

## Stack change (decided 2026-11-09)

Checkpoint 1 proposed Laravel, Blade and MySQL. On 2026-11-09 the team decided to build CampusBid with React, TypeScript and Supabase (Postgres, Auth, Storage) instead. Reason: one hosted backend covers the database, sign-in and photo storage, Row Level Security lets the database enforce who may see and change each row, and the team does not have to run and host a PHP server for a three-day build. The build does not follow the Checkpoint 1 stack.

The Checkpoint 1 classroom responses (U01–U05) are design inputs, not usability sessions or proof of demand. Their dates are not development dates.

## 2026-11-12, Day 1: Phase 0 and Phase 1

Development started on 2026-11-12, about 20:50. The code in this session was drafted with AI assistance (see README) from the team's specification.

### Phase 0: environment check and plan

- Windows 11 Pro, Node.js 26.7.0, npm 11.19.0. Vite 8 requires Node `^20.19.0` or `>=22.12.0`, so no runtime change was needed.
- `C:\Users\Admin\Desktop\DEV\campusbid` held only the handoff documents. The app repository was created in its `app` subfolder so the handoff files stay outside Git.
- Git identity is the existing global one (maxxNcode). No repository-local identity is set.
- Blocker: the team's Supabase project does not exist yet, so nothing could be run against a real database.
- Plan: scaffold with `create-vite` (react-ts), write the migrations as SQL files, build the account screens, write the seed script and integration tests, and run the tests once the project exists.

### Phase 1: accounts and approval

| Commit | Change |
| --- | --- |
| 4d2b462 | Vite + React + TypeScript scaffold, sample content removed |
| f6aae74 | Schema: profiles, categories, listings, purchase_requests |
| 5ac34df | Row Level Security, sign-up trigger, approval guard trigger, `review_account()` |
| 0789419 | Supabase client, database types, `.env.example` |
| 5436217 | Registration, sign in, sign out, empty Browse page |
| 71e4bb5 | Pending approval gate |
| fc863d2 | Admin account approval page |
| 6dbee0a | Seed script for categories and demo accounts |
| a050284 | Integration tests for checks 1 and 2 |
| b187d24 | Registration message fix |
| d55df13 | README |

Decisions:

- `reviewed_by` / `reviewed_at` instead of `approved_by` / `approved_at`, because the same columns also record a rejection.
- The listing and request tables exist now, but clients can only read them. Write rules arrive with the listing and request features.
- A partial unique index allows only one accepted or completed request per listing, as a last guard against double reservation.
- Programs offered in forms: BS Information Technology, BS Civil Engineering, BS Mechanical Engineering and Other (only programs confirmed on the UC Main Campus list).

Verification done today is listed in `docs/testing.md`. The Supabase integration tests have not run yet.

### Day 1 review fixes (about 21:08–21:12)

The Day 1 review found no blockers and three should-fix items, all fixed:

| Commit | Change |
| --- | --- |
| a1be134 | Buyers keep seeing listings they requested after sale or withdrawal (security definer helper, no policy recursion) |
| 8b45030 | New database functions are no longer callable by `anon`/`authenticated` by default |
| 0fa221b | Seed runs only when `CAMPUSBID_ENVIRONMENT=development` is set explicitly |
| c856d18 | Offline SQL checks moved into the repository (`npm run test:offline`) |

Minor review items not changed: profile column exposure and the Phase 3 request checks are recorded in `docs/known-issues.md`; re-approving a rejected account is a team decision and stays documented; the raw error for malformed direct API sign-ups does not affect the app's form.

Next: the team creates the Supabase project, then the migrations, seed and tests are run for real. Phase 2 (listings) waits for review.

## 2026-11-16, Day 2: Phase 2 (listings)

Session from about 19:10 to 19:35. Still no Supabase project, so everything was checked offline (see `docs/testing.md`).

| Commit | Change |
| --- | --- |
| 1bf32c5 | Listing insert/edit rules, private photo bucket and its policies; Sell an Item form with photo upload; item details page |
| 9ffbfab | Browse: keyword search, category and program filters, reserved toggle, pagination, empty states; seller names through `member_names()`; profile rows no longer readable by other members |
| b6fc8d1 | `withdraw_listing()`; My Listings with a status filter and a confirmed Withdraw |
| d8912b8 | Seed: ten demo listings with placeholder photos (seven available, two sold, one withdrawn) |
| 23ac664 | Integration tests for checks 3, 11 and 12, plus form checks that run without a project |

Decisions:

- Clients send only the descriptive listing fields. The seller is always the signed-in user and every new listing starts as available; status changes go through database functions.
- Only available listings can be edited, so nothing changes under a buyer once a listing is reserved.
- Withdrawing cancels pending requests with a reason instead of deleting them, so the history stays. A withdrawn listing cannot be reopened.
- Browse shows available items only. "Also show reserved items" adds reserved ones; sold and withdrawn items appear only in the seller's My Listings and to buyers who requested them.
- Keyword search requires every word to appear in the title, description or model/edition. Punctuation is removed before the query is built.
- Photos are optional when editing (the current one is kept) but required when creating a listing, as the specification lists a photo among the listing fields.
- Request buttons are not shown. The item page says requests arrive in the next phase.

The offline checks found a mistake in their own setup: a Day 1 check that is expected to fail had rolled back the creation of a second pending applicant, so the first Phase 2 checks for that applicant passed without the user existing. The setup now creates the applicant in its own block (commit 9ffbfab). The Day 1 check "buyer cannot insert listing" became "pending user cannot insert listing", because approved members may now create listings.

## 2026-11-20, Day 3: Phase 3 (purchase requests and meetups)

| Commit | Change |
| --- | --- |
| 8db4f43 | Request sending, meetup places and price seen |
| 9992c4f | Accept and decline functions |
| 9474536 | Cancel and complete functions |
| 471a880 | Request pages with confirmed actions |
| c758d0b | Integration tests for requests |

Decisions:

- A withdrawn listing is not reopened; the seller lists the item again.
- Each request stores the price the buyer saw.
- Each transition is one database function that locks the listing row first, then the request, then re-checks approval, ownership and state.
- Review fixes (same day): expired pending requests cannot be accepted, a pending cancel needs no reason, an accepted cancel on a non-reserved listing raises, and My Requests loads listings in one query (commits b2d79e2, 8ba4980).
- Replays give a plain message instead of changing anything.

## 2026-11-23, Phase 4 part A: everything that does not need the database

No Supabase project exists yet, so the real screenshots, the seed, the 51 Supabase integration tests, the two-buyer race and the full two-session run are waiting. Done in this session:

| Commit | Change |
| --- | --- |
| e0bc4b5 | `npm run setup:check`, `npm run reset:demo`, offline tests for both, "Day of setup" in the README |

- `setup:check` reads `.env`, confirms the project answers, that every table and function from the migrations and the `listing-photos` bucket exist, that "Confirm email" is off, and lists what is missing. It never prints a key. A test keeps its list of tables and functions in step with the migration files.
- `reset:demo` refuses unless `CAMPUSBID_ENVIRONMENT=development`, deletes only the `@example.test` accounts' data and runs the seed. The refusal and the setup check are tested against a local stub server; the delete itself has not run against a real project.
- Usability pass at 360 and 1280 px with the stubbed browser run (a check, not evidence): every field has a label, buttons and links have names, the first Tab stop shows a focus ring, no page scrolls sideways, missing items show "not found" messages, and a failed photo shows "No photo available". No fix was needed.
- Records brought up to date: demo plan, metrics, contributions, scope, known issues, testing, and `docs/checkpoint2-evidence.md` for the PM.

Dates in this log are the real dates of the sessions (2026-11-12, 2026-11-16, 2026-11-20 and 2026-11-23). The stack change from the Checkpoint 1 plan (Laravel, Blade, MySQL) to React, TypeScript and Supabase was decided on 2026-11-09 and is explained at the top of this file.

## 2026-11-25, UI polish

The screens got a finished Bootstrap theme (since replaced, see 2026-12-07), confirm dialogs for actions that cannot be undone, and the Back-after-search fix. Checked in demo mode at 360, 768 and 1440 px.

## 2026-12-02, Phase 4 part B: first run on the team's Supabase project

| Commit | Change |
| --- | --- |
| 0729fb7 | Migration granting `service_role` table access, which newer Supabase projects no longer give by default (real bug: the seed, setup check and tests failed with "permission denied") |
| 5dcc0c0 | Request tests record a review time when they approve a member (real test bug: the profile check rejected the update) |
| 9425ecd | Database types regenerated from the live schema |
| a8377ea | The "request sent" notice shows only while the request is pending (found in the real two-session run) |
| 0145ffc | Request, My Listings and approval pages fetch the new state before showing an action's message, so status, timeline and buttons always match it |

Setup check, seed, `reset:demo` and all 75 tests (51 of them on Supabase, including the two-buyer race) passed on the real project. The two-session main flow ran end to end, and five screenshots of the real app were saved (since replaced by the 2026-12-07 live set). Details in `docs/testing.md`.

## 2026-12-07, Bootstrap to shadcn/ui

The team switched the screens from Bootstrap to shadcn/ui (Radix primitives styled with Tailwind CSS 4). Radix gives the dialogs, menus, mobile sheet and tabs tested keyboard and focus behaviour, and the component code lives in the repo where the team can change it. The layout now follows a second-hand marketplace (search in the header, photo-first cards, the item page split into photo and price columns). Business rules, RPCs, migrations and the data layer did not change. Library, reasons and tokens are in `docs/design.md`.

| Commit | Change |
| --- | --- |
| 37caab8 | shadcn/ui on Tailwind 4; layout, header with search, footer and shared pieces |
| a379007 | Browse and the item page; licensed stock photos for the seed listings, captioned "Demo listing. Stock photo, not the seller's item." (credits in `docs/photo-credits.md`) |
| 0ecb535 | Sign in, registration, the pending page and 404 |
| 4e5e7c9 | Sell, Edit and My Listings |
| 927ea9d | My Requests, Requests Received and the request page |
| 1e847fe | A read-only My account page; admin approvals |
| 713cee7 | Bootstrap, the old stylesheet and unused components removed |

The two-session main flow (sell, search, request, accept, hand over) ran on the real project at 1440 and 360px with no sideways scroll. The screenshots in `docs/screenshots/` were retaken from that run, and `reset:demo` put the project back to its starting data afterwards.

## 2026-12-07, live deploy and final fixes

- Deployed to Vercel: https://campusbid-liart.vercel.app (`vercel.json` rewrites every path to `index.html`). Vercel holds only the project URL and the publishable key. The Supabase Auth site URL and redirect allow-list now point at the live URL (plus `http://localhost:5173`).
- Student decision: after a decline or cancel, a buyer may send a new request for the same item, with one open (pending or accepted) request at a time (a2fc26a, migration `20261207050000`, test check 4b, four offline checks).
- Seed timestamps now run in order: listed, then requested, accepted and handed over (af86eeb).
- Routes are lazy-loaded, so the first download is about half the size (c0d149c). Favicon, page description and theme colour added (85f83aa).
- The full flow ran on the live URL in separate browser sessions at 1440 and 360 px: register, approve, reject, list with a photo, search and filter, request, refresh, accept, same meetup on both sides, decline, cancel, a new request after the cancel, handover to Sold, withdraw, sign out. No browser errors. The screenshots in `docs/screenshots/` come from these runs, and a backup video of the 1440 run was recorded (kept outside the repository).
- Afterwards the run's applicant accounts were deleted and `reset:demo` restored 4 users, 10 listings, 2 requests, 10 photos. `npm test` 76 of 76, `test:offline` 170 of 170, typecheck, lint and build passed.

## 2026-12-07, bidding added (scope change)

- Student decision: CampusBid is a bidding marketplace, so bidding moves into this release (it was deferred in the handoff). Recorded in `docs/scope.md`.
- Migrations `20261207060000_add_bidding` (sale mode, bid settings, `bids` table with row-level security, `place_bid()` and `accept_winning_bid()`) and `20261207062000_let_service_role_arrange_auctions` (lets the seed and tests create ended auctions).
- Screens: fixed price or bidding on Sell and Edit, current bid and time left on Browse cards, a sale-type filter, the bid panel on the item page (countdown, history, bid box, refreshes every 8 seconds), bid status in My Listings, and "My bids" on My Requests.
- `reset:demo` seeds four bid listings, one of them already ended so the seller can show accepting the winner.
- The app shows CampusBid branding only; the team credit stays in the docs.
- `tests/bids.test.ts` (8 tests) runs on the real project. Live check at 1440 and 360 px: one demo user bid, a second was refused below the minimum, then outbid, and the first saw the outbid notice without reloading.

## 2026-12-07, whole campus instead of engineering and IT (scope change)

- Student decision: CampusBid is for the whole UC Main campus. The "For UC Main engineering and IT students" pill and all engineering/IT wording are gone from the landing page, the sign-in and register panel, and the share description. The public pages name no department.
- `src/lib/programs.ts` now lists the university's undergraduate programs; sources are in `docs/uc-main-programs.md`. Existing demo accounts keep valid programs.
- There are eight categories now, all added through the seed's slug upsert, with no migration.
- "A student project, not an official university service." was removed from the app. The footers show a BETA badge instead; the sign-in and register screens show neither. The orange accent bar, the faded logo watermark, the floating "Request pending" card and the orange arc on the landing page were removed.

## 2026-12-10, account self-service

- Student request: close the account items in `docs/known-issues.md`.
- Password reset by email: "Forgot password?" on sign-in opens /forgot-password, which calls `resetPasswordForEmail` with a redirect to /reset-password; that page sets the new password with `updateUser` once the link has signed the user in. Both URLs (live and localhost) are on the Supabase Auth redirect allow-list. The built-in mailer allows about 2 emails an hour.
- Reject with a reason: migration `20261210090000_add_rejection_reason` adds `profiles.rejection_reason` and a third argument to `review_account()`, required for a rejection. The admin types it in a dialog; the applicant sees it on the not-approved screen.
- Reapply: migration `20261210091000_let_rejected_applicants_reapply` adds `reapply_account()` (rejected to pending, own row only, clears the reviewer, time and reason). The not-approved screen has an "Apply again" form.
- Edit my profile: migration `20261210092000_let_members_edit_program_and_year` adds `update_my_profile()` for approved members (program and year level). Decision: the name stays locked because it is what an admin matched to the student in person; students do shift programs and move up a year, which does not change who they are. Direct profile updates from the browser are revoked, so every profile change now goes through a checked function.
- Tests: `tests/profile-changes.test.ts` (18 tests on the real project) and 18 new offline checks: reasons required and visible only to the applicant and admins, reapply only from rejected, no escalation of name, status or admin flag.

## 2026-12-11, buyer-seller chat (scope change)

- The student asked for chat between buyer and seller once the seller accepts a request or the winning bid. Recorded in `docs/scope.md`.
- Migration `20261211090000_add_request_chat`: `messages` table, a read policy for the request's buyer and seller (approved members only), `send_message()` (membership, accepted status, 1 to 1000 characters, 20 a minute), `mark_messages_read()` (only the other side's messages), `unread_message_counts()`, and the table added to the Realtime publication.
- Request page: a Chat panel (bubbles, Manila times, Enter to send, Shift+Enter for a new line, empty and read-only states). Unread badges on the sidebar items, the phone menu button and each request in My requests and Requests received. After accepting a winning bid the seller lands on the chat; the item page links to it for both sides.
- No duplicate messages: rows are merged by id, so the sender's own message coming back through Realtime is dropped. The chat fetches again whenever the connection reopens or the tab becomes visible.
- Found and fixed while testing: Postgres `trim()` keeps newlines, so a message of blank lines got through. `send_message()` now strips all leading and trailing whitespace and the table check refuses it too.
- `tests/chat.test.ts`: 8 tests on the real database (outsider and pending applicant cannot read or send, chat before acceptance refused, empty and too long refused, no direct writes, read marking only for the recipient, winning-bid chat, read-only after completion or cancel, rate limit). The setup check lists the new table and functions.
