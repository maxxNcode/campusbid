# Known issues

Open items first, then closed ones. Owners marked "proposed" are not confirmed by the team. Updated 2026-12-10.

| Issue | Impact | Workaround | Owner | Next action |
| --- | --- | --- | --- | --- |
| No real usability session (T01 to T03) has happened | Unaided task success is not measured | None | Rene (proposed) | Run and record sessions in `docs/feedback-template.md` |
| The photo bucket checks the declared file type, not the file contents | A non-image could be uploaded with an image type | Photos are shown only in `<img>` tags through short-lived signed links to approved members | Team | Revisit if photos are ever served another way |
| Functions owned by `supabase_admin` (some extension functions) keep Supabase's default grants; the revoke migration covers functions created by `postgres` only | An extension added later may expose functions to `anon` | Check new extension functions after adding one | Team | List functions in `public` that `anon` can execute after adding an extension (query in `docs/testing.md`) |
| An expired pending request (meetup time passed) can only be declined | The buyer must pick new times | The seller declines with a reason; the buyer can then send a new request | Team | None |
| A seller can change the price of an available listing after a request arrives and before accepting | The buyer may be accepted at a different price than the one they asked at | Each request stores `price_seen`; the request pages show it and a notice if the price differs | Team | Accepted as is for the pilot; revisit if the panel asks |
| Offline demo mode (`npm run demo`) copies the database rules in TypeScript, without real sign-in, locking or the photo bucket | It could drift from the migrations, and it proves nothing about Supabase | Clearly labelled banner on every page; its own unit tests | Team | Use only as a backup; never as evidence |
| A seller can mark a request completed before the meetup time | The handover may legitimately happen early, so it is allowed | None needed | Team | None |
| Keyword search uses `ilike` on title, description and model/edition, without an index | Fine for hundreds of listings; slower with many thousands | None needed now | Team | Add a trigram or full-text index if the pilot grows |
| Password reset emails come from Supabase's built-in mailer | It allows about 2 emails an hour for the whole project, and Supabase documents that it delivers only to addresses in the project's team, so real members may not get the email | An admin sets a new password in the Supabase dashboard | Team | Add a custom SMTP sender (Project Settings > Auth > SMTP) before real members rely on reset |
| A member cannot change their own name | A typo in an approved name stays until an admin fixes it | An admin edits it in the Supabase dashboard. Before approval, a rejected applicant corrects it by reapplying | Team | None: the name is what the admin matched to the student in person, so changing it would need a new review |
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
| 2026-12-10 | No password reset in the app | "Forgot password?" on sign-in sends Supabase's reset email; /reset-password sets the new password from the link. The redirect allow-list has /reset-password for the live URL and localhost |
| 2026-12-10 | An admin rejected an applicant without a reason | Reject asks for a reason (3 to 500 characters, required by `review_account()`); the applicant sees it on the not-approved screen. Only the applicant and admins can read it (migration `20261210090000`) |
| 2026-12-10 | A rejected applicant could not reapply | The not-approved screen has an "Apply again" form; `reapply_account()` allows only rejected to pending on the caller's own row and clears the old review (migration `20261210091000`) |
| 2026-12-10 | My account was read-only | An approved member edits program and year level through `update_my_profile()`; the name stays locked (see the open row). Direct profile updates from the browser are now refused entirely (migration `20261210092000`) |
| 2026-12-07 | Seeded sold items had their request, accept and handover times out of order | The seed dates them in order (af86eeb) |

- 2026-12-11: chat was out of scope in the handoff. The student added it (see `docs/scope.md`). Limits: plain text only, no photos, no push or email notifications (the unread badges show inside the app), and a chat is read-only once the request is completed, cancelled or declined.
