# Assignment development record

## Team and setup

Authors: Sebastian Szeliga and Joel Ramirez.

Repository: https://github.com/SS08-School/flappy2

Repository visibility and collaborator access: group member to confirm.
Vercel project and deployed URL: group member to record.

## Stage verification record

| Stage | Local evidence | Deployed manual verification |
| --- | --- | --- |
| Deployment preparation | Root server.js and Vercel adapter prepared | Pending user confirmation |
| Existing static server routes | Automated route checks available | Pending |
| Account/leaderboard demo | Requirements recorded; implementation pending | Pending |
| Advanced features | No new work in this task | Pending |

Local setup checks on December 21, 2026: the shared request handler returned the
exact page, obstacle worker and official PNG bytes; private source/configuration
and environment-file URLs returned 404; POST to the absent registration API
returned 405. Existing static-server and atlas checks passed. No deployed or
manual gameplay checks have been claimed for this setup change.

Do not check off deployed stages based only on local automated tests. The user
provides browser console messages and Vercel logs; Codex does not visit the
deployed Vercel site under this assignment's rules.

## Three prompts that worked

1. “make the site work where the game covers the whole screen, no scrolling,
   no outside of game buttons” with the supplied official sprite sheet.
   Result: the existing game uses one fitted game frame and sprite-based UI.
2. “stage 2 is identical to 1 ... but they move randomly up and down, but
   predictably” followed by equal speed and common height-range refinements.
   Result: four stage 2 pairs use independent phases with shared movement rails.
3. “stop making it so the game forces a fullscreen (f11) when you click on the
   screen, the game should still be able to run without fullscreen.”
   Result: existing clicks and taps play without requesting fullscreen; F11 is
   an explicit separate action. Deployed/manual confirmation remains to record.

## One Codex error

When varying independent moving-pipe speeds, Codex also desynchronized pipe
groups that were meant to move together. The user identified this in the groups
of three and the roof formation. Subsequent changes restored intentional group
movement; tests distinguish grouped motion from independent moving gates.

## Code explanation guide

- `server.js`: allowlisted static HTTP responses, content types and security
  headers; exports the shared request handler and a local server factory.
- `api/index.js`: re-exports that handler for Vercel; contains no game logic.
- `public/index.html` / `style.css`: game frame, sprite buttons and layout.
- `public/game.js`: input, drawing, screen transitions, sound and frame timing.
- `public/engine.mjs`: simulation, collision, score and difficulty progression.
- `public/level3-chunks.mjs` and related modules: authored obstacles, joins and
  background preparation. Sprite coordinates remain in `public/assets.mjs`.
- `tests/`: automated regression checks, supplementing the required manual runs.

Each member should trace a flap from its browser event through physics and
rendering, explain an HTTP response, and explain how sprite coordinates and
uniform display scaling work before submitting the report.
