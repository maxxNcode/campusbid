# Scope and status

Status values: Done (works and checked on Supabase), Partly done, Not started, Cut.

Updated 2026-12-07. Every promised feature ran on the team's Supabase project: the integration tests on 2026-12-02 and the full two-session flow on the live app (https://campusbid-liart.vercel.app) on 2026-12-07. Results and dates are in `docs/testing.md`.

| Promised feature | Status | Evidence | Notes |
| --- | --- | --- | --- |
| Register, sign in, sign out (Supabase Auth) | Done | `tests/account-access.test.ts`; live run 2026-12-07 (register, sign out for seller, buyer and admin) | No password reset; an admin resets one in the Supabase dashboard |
| Manual student-status approval with pending/approved states | Done | Admin approvals page; account-access tests; live run (approve Miguel Tan, reject a new applicant, applicant sees the decision) | A rejection has no reason field |
| Seeded approved buyer, seller, admin and pending applicant | Done | `scripts/seed.ts`, `npm run reset:demo` on the real project | |
| Marketplace with search, filters, pagination, empty states | Done | `tests/listings.test.ts`; live run (header search plus category filter) | Available items only by default; reserved on request |
| Create, view, edit listings with photo and condition disclosure | Done | Listing and storage tests (bucket type, size and folder limits); live run (list with a photo) | |
| My Listings and withdraw | Done | `withdraw_listing()` tests; live run (withdraw with confirmation) | |
| Seeded demo listings (10, with licensed stock photos) | Done | `scripts/demo-listings.ts`, `scripts/seed-photos/`; 10 photos in Storage after `reset:demo` | |
| Purchase requests: send, accept, decline, cancel, complete | Done | `tests/requests.test.ts` (11 tests, two-buyer race included), 170 offline SQL checks; live run (accept, decline, cancel accepted, new request after cancel, cancel pending, handover to Sold) | One open request per buyer per item; a new one is allowed after a decline or cancel. A withdrawn listing is not reopened (see below) |
| Incoming and outgoing request views | Done | My Requests, Requests Received, request page; live run (seller and buyer see the same meetup) | |
| One-step setup check and development-only demo reset | Done | `npm run setup:check`, `npm run reset:demo` on the real project, `tests/setup-scripts.test.ts` | |
| Admin approval page | Done | `src/pages/AdminApprovalsPage.tsx`; live run | |
| My account page | Done | `src/pages/AccountPage.tsx` | Read-only by design: name and program are checked at approval |

Outside this release (unchanged): auctions, payments and fees, chat and notifications, ratings, multiple campuses, native apps, AI recommendations, maps.

Decision (Day 3, student choice): a withdrawn listing cannot be reopened. The seller lists the item again. Each request also records the price the buyer saw when sending it (`price_seen`), and the request pages show it.

Decision (2026-12-07): after a decline or cancel, a buyer may send a new request for the same item, with only one open (pending or accepted) request at a time. Migration `20261207050000`.
