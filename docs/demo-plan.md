# Five-minute demo plan

Live app: **https://campusbid-liart.vercel.app** (the team's Supabase project).

Status (2026-12-07): the whole script below ran on the live app in two separate browser sessions, at 1440 px and at 360 px, with no browser errors. Screenshots from that run are in `docs/screenshots/`. Details in `docs/testing.md`.

## Script (about five minutes)

| Time | What to show | Proposed presenter |
| --- | --- | --- |
| 0:00–0:45 | The specific campus problem and the Checkpoint 1 classroom design inputs (U01–U05). Say these were design inputs, not usability findings | Mark |
| 0:45–1:15 | Admin window: sign in as admin@example.test, open Admin approvals, approve Miguel Tan. Say that student status is checked in person and no ID photos are kept | Lance |
| 1:15–2:00 | Seller window: sign in as seller@example.test, Sell an item, add a photo, a price, the condition and any defects, publish. The item page opens | Lance |
| 2:00–2:45 | Buyer window: sign in as buyer@example.test, type the item in the header search, pick its category, open it, choose a meetup place and time, add a note, send the request | Nicholas |
| 2:45–3:30 | Seller: Requests Received, open the request, Accept. The item shows Reserved. Buyer: refresh My Requests; the request shows Accepted with the same meetup place and time the seller sees | Lance and Nicholas |
| 3:30–3:50 | Seller: Mark as handed over. The request shows Completed, the item Sold, and it is gone from Browse | Lance |
| 3:50–4:30 | Real feedback and the fix it led to, and one known limitation. If no session ran, say validation is pending (see `docs/feedback-template.md`) | Rene |
| 4:30–5:00 | Next test, deferred auctions and payments, and what the team needs from the mentor | Mark |

If there is time for a question: a buyer can cancel an accepted request with a reason (the item goes back to Available), and can send a new request afterwards; only one open request per item is allowed.

## Accounts

Fictional demo accounts, created by `npm run seed`. They all use one demo password, which is not in the repository; the team leader has it.

| Use | Account |
| --- | --- |
| Seller (normal browser window) | seller@example.test |
| Buyer (a second browser profile, or a private window) | buyer@example.test |
| Admin (a third profile or private window) | admin@example.test |
| Pending applicant, approved during the demo | pending@example.test |

A private window is for the live app only. In offline demo mode (below) a private window does not share the data.

## Setup before the slot

1. Open the Supabase dashboard once to wake the project (free projects pause after a week without use).
2. On the team leader's machine, `npm run reset:demo` (development project only) to start from clean demo data: 4 accounts, 10 listings, 2 requests, 10 photos.
3. Open https://campusbid-liart.vercel.app in three browser profiles and sign in as admin, seller and buyer.
4. Check that the Browse photos load.
5. Keep the screenshots in `docs/screenshots/` and the backup recording open in another tab.

Do not reset data or run migrations against a database that might hold real user work.

## If something fails

- Photos do not load: the page shows "No photo available" and the flow still works; say so.
- The live app or the project does not answer: show the backup recording and the screenshots, and say plainly that the live run could not happen.

## Offline demo mode (backup only)

If there is no internet, `npm run demo` runs the same screens on data kept in the browser (see "Offline demo mode" in the README). Use two tabs of the same browser for seller and buyer, or the account switcher in the yellow banner; a private window does not share the data. Press "Reset demo data" before starting.

Say out loud that this is the offline demo mode and not the real database. Demo mode screenshots are **not** Checkpoint 2 or final evidence: evidence comes only from the real app on the Supabase project.

## Backup recording

Recorded 2026-12-07 from the 1440 px live run: one video per browser session (applicant, admin, seller, buyer), no sound. The files are kept by the team outside the repository because of their size.
