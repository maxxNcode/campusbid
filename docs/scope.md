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
| My account page | Done | `src/pages/AccountPage.tsx` | Program and year level editable (2026-12-10); the name stays as an admin approved it |
| Bidding: list an item for bids, place bids, accept the winning bid | Done | `tests/bids.test.ts` (8 tests, two-bidder race included); live run 2026-12-07 (one demo user bid, another outbid, the first saw "You have been outbid" without a reload) | Added 2026-12-07, see the decision below |
| Buyer-seller chat after acceptance | Done | `tests/chat.test.ts` (8 tests on the real database); offline demo store | Added 2026-12-11, see the decision below |

Outside this release: payments and fees, notifications (email or push), ratings, multiple campuses, native apps, AI recommendations, maps.

Decision (Day 3, student choice): a withdrawn listing cannot be reopened. The seller lists the item again. Each request also records the price the buyer saw when sending it (`price_seen`), and the request pages show it.

Scope change (2026-12-07, student decision): CampusBid is for students of the whole UC Main campus, not only engineering and IT. The public pages name no college or department. The program list in the sign-up and listing forms now covers the university's undergraduate programs (sources in `docs/uc-main-programs.md`). Categories widened from five to eight: Books and modules, Calculators and gadgets, Lab and drafting tools, Project kits, Uniforms and PE wear, Art and studio supplies, Nursing and medical kits, Other supplies. The old slugs are kept, so existing listings keep their category, and no migration was needed. In the app, the "student project, not an official university service" line became a small BETA badge in the footer. The disclaimer stays in this README and the docs.

Scope change (2026-12-07, student decision): CampusBid is a campus bidding marketplace, so bidding is in this release. This replaces the handoff lines that said fixed price only and deferred auctions. A seller picks fixed price or bidding when listing. A bid listing has a starting bid, a minimum raise and an end time (10 minutes to 30 days ahead). Members bid through `place_bid()`, which locks the listing row so two bids at once cannot both win. The settings lock once the first bid is in. After the end time the seller accepts the highest bid with `accept_winning_bid()`, which creates an accepted request at the bid amount; the usual meetup, handover and Sold steps follow. With no bids the seller relists with a new end time or switches to a fixed price. Migrations `20261207060000_add_bidding` and `20261207062000_let_service_role_arrange_auctions`. The offline demo mode (no Supabase) still shows fixed-price listings only.

Decision (2026-12-07): after a decline or cancel, a buyer may send a new request for the same item, with only one open (pending or accepted) request at a time. Migration `20261207050000`.

Scope change (2026-12-11, student decision, word for word: "add a chat feature also add a chat feature in the bidding where if the seller accepts the bid they can now chat to each other, make it simple working and bug free"): chat is in this release. This replaces the handoff line that put chat out of scope. Each purchase request has one chat between its buyer and the seller. It opens when the seller accepts: a fixed-price request accepted with `accept_purchase_request()`, or a winning bid accepted with `accept_winning_bid()` (which creates an accepted request, so one rule covers both). Sending is allowed only while the request is accepted. After it is completed, cancelled or declined, both sides can still read the history but nobody can send. Messages are plain text, 1 to 1000 characters after trimming, at most 20 a minute per member. Clients only read the `messages` table; they write through `send_message()` and `mark_messages_read()`, and the badges use `unread_message_counts()`. New messages arrive live through Supabase Realtime. Migration `20261211090000_add_request_chat`. The offline demo mode has the same chat, live across tabs of one browser.
