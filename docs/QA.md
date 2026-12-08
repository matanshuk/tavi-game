# QA

> Findings from the QA agent that plays the built game in a browser (see [WORKFLOW.md](../WORKFLOW.md#4-checks-and-qa)). **Every pass adds a new section at the top.** When a finding is handled, mark it ✅, or move it to the [backlog](backlog.md) as a B item and link it.
> Screenshots go in `docs/qa-shots/YYYY-MM-DD/`.

<!-- One section per pass:
## YYYY-MM-DD: what was checked (commit abc1234, round / PR)
How: browsers and widths, what was played.

**Worth fixing**
- [ ] 🔴/🟡 finding · where (screen, device, width) · what happened vs what we expected · screenshot

**Polish**
- [ ] 🟢 ...

**What passed**
1. ...

**Still to check on a real device** (microphone, MIDI keyboard, iPhone Safari audio, feel)
- ...
-->

## 2026-12-08: round 1 (branch `round-1`)

**Focus:** loading (B-3), MIDI prompt (B-6), screen sizes (B-7), text fit (B-5).

### B-3 · First load (measured by the B-3 agent, fresh browser context, 1280×720)
| | first paint | what the player sees | menu finished | ready to play |
|---|---|---|---|---|
| Before (live site), Fast 4G | 0.50 s | unstyled menu with empty image boxes until 2.0 s | 2.0 s | 2.1 s |
| After, Fast 4G (local server with gzip, like Pages) | 0.12 s | loading screen only | 2.0 s, shown at once | 1.9 s |
| Before (live site), unthrottled | 0.45 s | same unstyled menu | 0.65 s | 0.65 s |
| After, unthrottled (local server, not like-for-like) | 0.07 s | loading screen only | 0.39 s | 0.15 s |

Screenshots: [`qa-shots/round-1/`](qa-shots/round-1/) (`B-3-before-*`, `B-3-after-*`). The 2.5 MB inline script is still what limits the 2 s on 4G (see backlog).

### B-7 · Screen sizes (B-7 agent, screenshots checked)
No black bars and no stretching at 1920×1080, 1366×768, 2560×1440, 3440×1440 (21:9), iPad 1024×768 and 768×1024, phone 844×390: the world is drawn wider/taller around the same 640×360 play area. Screenshots `B-7-*`. Left: story cutscenes are still 16:9 on black; tall screens get a flat dark band under the ground; scale isn't whole-number (same as before); no fps measurement on 4K yet.

