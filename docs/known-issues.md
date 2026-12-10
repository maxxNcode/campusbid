# Known issues

Open items first, then closed ones. Owners marked "proposed" are not confirmed by the team. Updated 2026-12-07.

| Issue | Impact | Workaround | Owner | Next action |
| --- | --- | --- | --- | --- |
| No real usability session (T01 to T03) has happened | Unaided task success is not measured | None | Rene (proposed) | Run and record sessions in `docs/feedback-template.md` |
| No password reset in the app | A member who forgets their password cannot recover it alone | An admin sets a new password in the Supabase dashboard | Team | Fine for a closed pilot; add reset by email if the pilot opens up |
| An admin rejects an applicant without a reason field | The applicant sees "not approved" but not why | The admin tells them in person, where student status is checked anyway | Team | Add a reason if the panel asks |
| My account page is read-only | A member cannot change their name or program | By design: these were checked at approval. An admin edits them in the dashboard | Team | None |
| A rejected applicant cannot reapply with the same email | They must ask an admin | An admin resets the profile in the Supabase dashboard | Team | Decide whether reapplication is needed |
| The photo bucket checks the declared file type, not the file contents | A non-image could be uploaded with an image type | Photos are shown only in `<img>` tags through short-lived signed links to approved members | Team | Revisit if photos are ever served another way |
| Functions owned by `supabase_admin` (some extension functions) keep Supabase's default grants; the revoke migration covers functions created by `postgres` only | An extension added later may expose functions to `anon` | Check new extension functions after adding one | Team | List functions in `public` that `anon` can execute after adding an extension (query in `docs/testing.md`) |
| An expired pending request (meetup time passed) can only be declined | The buyer must pick new times | The seller declines with a reason; the buyer can then send a new request | Team | None |
| A seller can change the price of an available listing after a request arrives and before accepting | The buyer may be accepted at a different price than the one they asked at | Each request stores `price_seen`; the request pages show it and a notice if the price differs | Team | Accepted as is for the pilot; revisit if the panel asks |
| Offline demo mode (`npm run demo`) copies the database rules in TypeScript, without real sign-in, locking or the photo bucket | It could drift from the migrations, and it proves nothing about Supabase | Clearly labelled banner on every page; its own unit tests | Team | Use only as a backup; never as evidence |
| A seller can mark a request completed before the meetup time | The handover may legitimately happen early, so it is allowed | None needed | Team | None |
| Keyword search uses `ilike` on title, description and model/edition, without an index | Fine for hundreds of listings; slower with many thousands | None needed now | Team | Add a trigram or full-text index if the pilot grows |
| The free Supabase project pauses after a week without use | The live app cannot sign in until it wakes | Open the Supabase dashboard before a demo | Team | Part of the demo setup in `docs/demo-plan.md` |

## Closed

| Closed | Issue | How |
| --- | --- | --- |
| 2026-11-16 | Approved members could read each other's full profile rows | Members read only their own row; other names come from `member_names()` (id and name only) |
| 2026-11-20 | A seller could change an available listing while a request was pending, unnoticed | Each request records `price_seen`, and the request pages show it |
| 2026-11-20 | A withdrawn listing could not be reopened | Student decision: it stays closed and the seller lists the item again (`docs/scope.md`) |
| 2026-11-20 | Meetup time in the future and cancel reasons were not checked by the database | Enforced in the request functions: future time, within 30 days, 07:00 to 20:00 Manila (latest start 20:00:00), reason of 3 to 500 characters for an accepted cancel |
| 2026-11-20 | Cancelling an accepted request on a non-reserved listing skipped the reopen silently | It now raises and changes nothing |
| 2026-11-20 | An expired pending request could be accepted | Accept refuses it; the seller can still decline |
| 2026-12-02 | Newer Supabase projects do not grant the public tables to `service_role`, so the seed, setup check and tests failed with "permission denied" | Migration `20261202090000_grant_service_role_table_access.sql` grants it; `anon` and `authenticated` are unchanged |
| 2026-12-02 | The request tests approved members without a review time, which the profile check rejects | The test helper records `reviewed_at` |
| 2026-12-02 | After a reload, a completed request still showed "Your request is sent" | The notice shows only while the request is pending |
| 2026-12-02 | After accept, decline, cancel or handover the message showed while the old status and buttons stayed on screen until the reload finished | The page loads the new state first, then shows the message (0145ffc) |
| 2026-12-02 | The seed, the 51 integration tests, the parallel double-accept, the photo bucket limits and the two-session flow had never run on hosted Supabase | All ran on the team's project; see `docs/testing.md` |
| 2026-12-02 | `src/types/database.ts` was written by hand | Regenerated from the live schema |
| 2026-12-07 | A buyer got one request per item for good, even after a decline or cancel | Decided: a buyer may send a new request after a decline or cancel, with one open (pending or accepted) request per item at a time. Migration `20261207050000`; tests check 4 and 4b, offline checks |
| 2026-12-07 | No backup recording of the demo existed | A video of the 1440 px live run was recorded (kept outside the repository) |
| 2026-12-10 | The offline demo (`npm run demo`) had no bidding, so it was not a full backup if the internet failed | The demo store now copies `place_bid` and `accept_winning_bid` (same rules and messages), seeds the same bid listings as `reset:demo` (the T-square has already ended, for the accept step) and supports relist or switch to fixed price. `tests/demo-bids.test.ts` mirrors `tests/bids.test.ts` and runs in `npm run test:offline` |
| 2026-12-07 | The app ran only on `npm run dev` | Deployed to Vercel: https://campusbid-liart.vercel.app |
| 2026-12-07 | Seeded sold items had their request, accept and handover times out of order | The seed dates them in order (af86eeb) |
