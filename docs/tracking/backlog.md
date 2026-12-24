# Backlog: changes for the next round

> **What it is:** ideas and fixes waiting for the next round. We don't start on them right away; when a round starts, the chosen items are done together (see [CLAUDE.md](../../CLAUDE.md), Backlog and rounds). Tech debt is in [tech-debt.md](tech-debt.md).
> **Who updates it:** Claude adds items when something is noticed; Bar and Matan prioritise.
> **When:** whenever an idea or fix comes up; a finished item moves to [done.md](done.md).
> **Entry format:** `B-n · title` · found by or reported by · why · how · done when (and how to check) · size (small / medium / large) · who, date. Numbers are never reused. **Next number: Bar B-47, Matan B-1156** (see CLAUDE.md, Working together). Every item stands on its own, without the chat it came from. Material for an item goes in `docs/qa/items/B-n/` and is linked from the item.

## Open

- [ ] 🚧 in progress: Matan's session, 2026-12-23 · **B-1152 · The game lives at tavichords.com** · Matan, 2026-12-23 (bought the domain at Cloudflare): the site and the payments run there. · **Why:** GitHub Pages is not meant for running an online business, and Paddle approves a checkout address. · **How:** Cloudflare Pages publishes `deploy` (CLAUDE.md section 4); the address in the share card, terms, about, docs and `deploy.js`; the old address redirects, except a guest with saved progress. Outside the repo: the Cloudflare project, domain and `www` redirect, the redirect URL in Supabase, the domain in Paddle. · **Done when:** the game, Google sign-in and a test payment work at https://tavichords.com/ and the old address redirects (`moved.js`). · **Size:** medium · Matan, 2026-12-23

- [ ] **B-1115 · Opened inside TikTok or Instagram: offer the real browser** · Matan, 2026-12-17: players from social media open the link in the app's own browser, where the microphone is often blocked or unreliable (reports for Instagram/Facebook; iOS in-app web views only get the mic in some apps). · **How:** detect in-app browsers by user agent (Instagram, FBAN/FBAV, TikTok/musical_ly/Bytedance, Snapchat, Line) and show a small banner on the welcome and home screens: "For the microphone, open TAVI in Safari / Chrome" with the steps (the ⋯ menu, Open in browser) and a Copy link button; the game stays playable with on-screen keys there. Event `inapp` with the app name for the admin numbers. · **Done when:** a test with each user agent shows the banner and none in Safari/Chrome; tried from a real TikTok and Instagram link on iPhone and Android (write which ones block the mic in `docs/qa/qa.md`). · **Size:** small · Matan, 2026-12-17 · **Note (2026-12-17):** Matan will test a real TikTok and Instagram link later.

- [ ] **B-1101 · Invite a friend: both get a free Premium week** · Matan, 2026-12-15 · **Why:** brings new players, not only higher conversion. · **How:** a signed-in player gets a personal invite link (`?ref=<code>`, code stored in Supabase per user); a new player who opens it and signs in gets 7 days of Premium (on top of the B-1100 free week, or right away if it is over); when the invited player buys Premium, the inviter gets 7 more days. Server decides (entitlement rows with plan `gift`, an expiry), never the page; one reward per invited Google account, no self-invites (same account / same device). Share button on the Premium screen and in Settings (Web Share API, copy link fallback). · **Done when:** premium.js/cloud.js mock covers: the link, the invited player's week, the inviter's week after a purchase, a self-invite refused. · **Size:** medium · Matan, 2026-12-15 · **Clash (2026-12-17):** every new player already gets a free Premium week (B-1100), so "both get a free week" gives a new friend nothing extra; decide the reward again before building it. · **Parked (Matan, 2026-12-17):** waits for the skin shop (M-1002); Claude's idea for then: the inviter gets a skin that can't be had any other way, granted when the friend beats the first boss (no fake accounts).
- [ ] **B-1102 · Email the day before the free week ends** · Matan, 2026-12-15 · **How:** one email on day 6 of the B-1100 free week ("Your free Premium ends tomorrow", what they keep, link to the Premium screen), only to signed-in players who ticked a clear opt-in ("Email me when my free week ends") and are 13 or older (simple age question at the opt-in; under 13: no email). Sent by a scheduled Supabase Edge Function through an email provider (Resend or similar; key only in Supabase secrets); unsubscribe link in every email; never a second reminder. · **Done when:** a check covers who is picked (opted in, 13+, day 6, not Premium, not mailed before); one real test email reaches Matan. · **Needs Matan:** an email provider account and a sending address. · **Size:** medium · Matan, 2026-12-15 · **Note (2026-12-17):** only players signed in with Google have an email; guests get nothing.
- [x] ~~**B-1103 · Streak freeze as a Premium perk**~~ · dropped by Matan, 2026-12-15: streak freezes will come from the reward boxes instead (not designed yet).




- [ ] **B-1040 · Story roadmap image for the new chapters** · Matan, 2026-12-10 · **How:** merged into B-1042 (Matan, 2026-12-10: the story map itself, made in PixelLab). · **Size:** small · Matan, 2026-12-10


- [ ] **B-46 · Flaky detect case "B-43 first C sign cleared by a strike"** · found in round 4 testing, 2026-12-09 · **Why:** it failed twice in full `npm test` runs on Windows (passing on rerun), probably under CPU load; `npm run deploy` runs `npm test`, so a flake blocks a deploy. · **How:** in `tests/browser/detect.js` find why the first strike is sometimes missed (strike detection timing vs the test clock, warm-up, `ONSET_JUMP` in `src/js/25-mic.js`); fix the test timing, or the detector if a real strike can be missed. · **Done when:** `node tests/browser/detect.js` passes 10 runs in a row, also while another test runs at the same time. · **Size:** small · Bar, 2026-12-09 · **Update 2026-12-11:** CI also failed `detect.js` once on "C played, C/E asked, -24 dB expect nohit ACCEPTED" in PR #17 (passed on rerun, no detection code changed in that PR); check this case under load too.
- [ ] **B-44 · Verify phone.js and micCheck.js in WebKit** · Claude, 2026-12-08: in CI (Linux WebKit, which has Web Audio) `phone.js webkit` hung after "main menu, portrait: no rotate screen" (PR #12), and Playwright's WebKit on Windows has no Web Audio at all, so both tests now skip in WebKit on every OS (`ios.skipWebkit`); Chromium runs them with the iOS shim. · **How:** on a Linux machine (or CI with a debug step) run `node tests/browser/phone.js webkit` and `micCheck.js webkit` and find what blocks (likely the results board step after rotating, or the fake mic stream from `createMediaStreamDestination` in WebKit); fix or adapt the shim, remove the `skipWebkit` calls, add the runs back to `test:webkit`. · **Done when:** both pass in WebKit in CI within their `guard.js` timeout. · **Size:** medium · Claude, 2026-12-08








<!-- Example:
- [ ] **B-0 · Short name** · Where: ... · How: ... · Done when: ... · Size: small · Bar, 2026-12-08
-->

