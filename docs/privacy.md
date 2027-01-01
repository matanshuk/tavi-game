# Privacy

Tavi is played by children, so it keeps as little as it can. The game works fully without an account.

## What stays on your device

Your progress, chord stats, settings and the streak are saved in your browser (`localStorage`). Without signing in, nothing leaves your device except the anonymous play numbers below.

## What is sent

- **Anonymous play numbers (everyone):** when the game has a backend, it sends small events: a visit, when the first screen showed and how many seconds passed until the first touch (or until the page was left without one), when a run starts and ends (mode, world or chapter, stage, difficulty, input, result, stars, misses, seconds, and how many times each chord was asked and played right), the result of a mic check (how many chords were heard), the first steps of a new player (what they chose to play on, whether the microphone started, whether they turned the phone, whether they reached the first chord), and which of our links brought you (for example our Instagram page). They carry a **random device code** kept in the browser, so we can count returning players. No name, no email, no IP address is stored by us. Only the game's admins can read them.
- **Progress for signed-in players:** if you choose "Sign in with Google", your stars, badges, streak and chord stats are saved to your account so they follow you to other devices. We see your Google email only to sign you in and to know whether you are an admin; we do not use it for anything else. Settings are not saved to the cloud.

## What is never stored

- **Sound.** The microphone is analysed on your device to hear the chords. No audio, recordings or microphone data are sent or saved, only the numbers above.
- Contacts, location, photos or anything else on your device.

## Payments (Tavi Premium)

Premium is sold by our reseller Paddle.com. Your card and billing details go to Paddle and are kept by them under [Paddle's privacy notice](https://www.paddle.com/legal/privacy); we never see your card number. We keep only what we need to unlock the game for your account: that you have Premium, which plan (monthly or lifetime), its dates and status, and Paddle's order and subscription ids. Delete my cloud data does not cancel a subscription: cancel it first in Settings > Account > Manage subscription.

## Deleting your data

- Settings > Account > **Delete my cloud data** deletes your saved progress from the cloud and the play numbers sent from this device, and signs you out. The progress on your device stays; "Reset progress" in Settings clears that.
- Without signing in there is nothing in the cloud tied to you; the anonymous play numbers cannot be traced to a person.

## For the team

**Before the new layer opens to players (B-1140 to B-1146), this note must also say:** signing in then also stores coins, looks, the picked nickname (two words from a list), the weekly XP and who invited whom; league groups show the nickname, look and XP to others; a live duel sends the nickname, look and answer times to the other player through Supabase Realtime and nothing is kept. "Delete my cloud data" already clears the stored rows.

The database and its rules are in `db/schema.sql`: row-level security on every table, events can be added by anyone but read only by admins, progress only by its owner. Admin emails live only in the `admins` table, never in the page. The Supabase publishable (anon) key in `src/js/17-cloud.js` is public by design and may be committed; the service-role key never goes in the repo.
