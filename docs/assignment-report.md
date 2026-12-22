# Assignment development record

## Team and setup

Authors: Sebastian Szeliga and Joel Ramirez.

Repository: https://github.com/SS08-School/flappy2

Repository visibility and collaborator access: group member to confirm.
Vercel project and deployed URL: group member to record.
Requested public name: Flappy Bird Versus. Requested Vercel project/address:
`flappybirdversus` / `https://flappybirdversus.vercel.app`, pending account
connection, availability and successful deployment. Use only free Hobby hosting
for this personal, non-commercial school project; no credit card or paid service.
Publishing preparation checks passed locally: Vercel adapter page/worker/binary
delivery, static-server and supplied-asset integrity, temporary-account rules,
menu caching, account sounds and the updated tab/app name. Vercel account access
is not yet connected; no public deployment has been claimed.

## Stage verification record

| Stage | Local evidence | Deployed manual verification |
| --- | --- | --- |
| Deployment preparation | Root server.js and Vercel adapter prepared | Pending user confirmation |
| Existing static server routes | Automated route checks available | Pending |
| Account/leaderboard demo | Implemented; model and isolated Chrome UI checks pass | Pending |
| Advanced features | No new work in this task | Pending |

Local setup checks on December 21, 2026: the shared request handler returned the
exact page, obstacle worker and official PNG bytes; private source/configuration
and environment-file URLs returned 404; POST to the absent registration API
returned 405. Existing static-server and atlas checks passed. No deployed or
manual gameplay checks have been claimed for this setup change.

The user clarified on December 21 that assignment milestones do not block local
feature implementation. Deployed verification remains a submission milestone;
do not mark it complete based only on local tests.

The account demo was checked in isolated Chrome instances at narrow and wide
resolutions: invalid usernames (including spaces), registration, the timed success
state, dynamic username buttons, a maximum-length name, profile opening, logout,
temporary login, Ready Back, a completed run, yellow leaderboard entry, fifty
slots, scrolling and scroll reset on reopening. UI layouts were also visually
inspected. The headless harness uses a deterministic animation clock; separate
gameplay regressions check actual input timing. No real phone or deployed test
is claimed. The user's visible browser was left alone while they wrote an email.
The existing gameplay and new session regression functions passed 45 checks,
including fullscreen timing, immediate flaps, physics, pipe generation, scoring,
asset integrity and responsive behavior.

A subsequent menu-performance check on December 21 identified repeated button
canvas recreation during screen changes. Caching removed 1,440 redundant button
rebuilds in a twenty-cycle fixture; unchanged home controls also produced zero
property writes over 240 frames. Countdown ticks reuse leaderboard rows. Isolated
Chrome checks at phone and desktop widths passed repeated menu navigation and
point-on-registration/login, die-on-logout and silent failed submissions. Input,
fullscreen timing, audio, temporary-account, asset and server checks also passed.
These checks do not measure latency on the user's physical monitor or replace
the pending deployed manual test.

Sprite sharpness: a screenshot comparison found 78 displayed colors inside a
three-color Back label because the parent UI transform filtered its canvases.
Layout scaling plus crisp canvas sampling restored the original three colors
in the same area. Isolated Chrome account/navigation checks passed at desktop,
portrait, landscape and device scales 1, 1.25, 2 and 3. Responsive, pipe sampling,
refresh-rate, immediate-input and fullscreen timing regressions passed as well.
Artwork and simulation were unchanged; rotated sprites retain normal thin raster
edges. Real-device and deployed manual verification remain pending.

Local verification on December 21, 2026 for the fullscreen/mobile pass: all 51
automated checks passed. Isolated Chrome checks passed at desktop, portrait and
landscape sizes, including a simulated coarse-pointer 3x-density display. These
checked the in-mockup fullscreen crop, persistent control, long-name clearance,
account/leaderboard white border plus both dark rows, and decoding all five
recordings with the PCM point copy. Background tests cover both timer ticks and
fully suspended callbacks, resolving elapsed flight time before returning input.
Rendering skips hidden pages, caps touch backing density at 2x and reuses pipe
poses. Actual phone audio, smoothness and browser fullscreen UI require device
verification; the automated checks do not establish those manual outcomes.

The follow-up mobile selection pass adds a touchstart guard and stray-selection
cleanup. Targeted input/fullscreen/account checks and isolated portrait/desktop
UI flows passed: they cover selection cancellation, one button action per touch
release, drag/cancel handling, immediate flaps, account editing and native board
scrolling. Native long-press UI on actual phones remains a manual check.

The user then reported that mobile buttons no longer worked. The broad
touchstart cancellation had suppressed native button clicks and relied on a
synthetic replacement; the earlier synthetic-event tests did not catch this.
The correction exempts buttons and removes that replacement, preserving trusted
native clicks. Ten targeted checks passed. A new isolated Chrome driver sends
native touch input: Account, Register, Login, Logout, Play, both Back controls,
leaderboard swipe, gameplay tap and Replay passed, with 17 trusted button clicks.
The fullscreen tap reached the API, but headless Chrome rejected entry as
"not granted"; fullscreen entry on a real phone remains unverified.

The scrollbar follow-up passed six targeted model/UI/server checks and isolated
portrait/desktop browser flows. Empty-track taps leave the list unchanged; only
the visible thumb starts a pointer-specific, clamped drag. Pixel checks confirm
the shortened thumb retains its original raised top center and bottom tip.
Native swiping on the user's actual phone remains a manual verification item.

## Three prompts that worked

1. “make the site work where the game covers the whole screen, no scrolling,
   no outside of game buttons” with the supplied official sprite sheet.
   Result: the existing game uses one fitted game frame and sprite-based UI.
2. “stage 2 is identical to 1 ... but they move randomly up and down, but
   predictably” followed by equal speed and common height-range refinements.
   Result: four stage 2 pairs use independent phases with shared movement rails.
3. The detailed modified-sprite-sheet prompt specifying temporary accounts,
   masked passwords, a weekly top 50 and fake data reset on refresh.
   Result: the supplied mockups now drive the in-game account/profile/leaderboard
   UI. Session rules and browser interactions passed the local checks above.

## One Codex error

The first account-field crop included the mockup's example username, so empty
password and confirmation fields incorrectly showed HELLO_11. Local Chrome
inspection caught it. Codex changed the field rendering to repeat only the
supplied blank brown end pixel, then draw actual input or asterisks separately.
The source artwork remains unchanged.

## Code explanation guide

- `server.js`: allowlisted static HTTP responses, content types and security
  headers; exports the shared request handler and a local server factory.
- `api/index.js`: re-exports that handler for Vercel; contains no game logic.
- `public/index.html` / `style.css`: game frame, sprite buttons and layout.
- `public/game.js`: input, drawing, screen transitions, sound and frame timing.
- `public/session-demo.mjs`: temporary accounts, completed-run statistics, seeded
  demo entries, ranking, weekly eligibility and reset. Nothing is persisted.
- `public/ui-art.mjs`: supplied glyphs/crops and pixel-based UI drawing.
- `public/game-ui.mjs`: account/profile panels, editing, board scrolling and UI
  callbacks. Game input ignores these controls while they are open.
- `public/engine.mjs`: simulation, collision, score and difficulty progression.
- `public/level3-chunks.mjs` and related modules: authored obstacles, joins and
  background preparation. Sprite coordinates remain in `public/assets.mjs`.
- `tests/`: automated regression checks, supplementing the required manual runs.

Each member should trace a flap from its browser event through physics and
rendering, explain an HTTP response, and explain how sprite coordinates and
uniform display scaling work before submitting the report.
