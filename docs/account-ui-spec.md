# Account and leaderboard UI

The user clarified that local implementation should continue without a deployment
gate. These notes preserve the complete authorized feature request.

## Supplied artwork

Use `FLAPPY BIRD MODIFIED SPRITES.png` and its embedded mockups. Its true 1x1
pixels replace the old sheet's 2x2 pixels, so compensate uniformly for scale.
Use the supplied character box as a font. Use the narrow Back button marked by
the green check, excluding the check itself. Ignore the cog. No generated art.
New UI spacing, button widths and text centering must follow the pixel grid.
Use the in-mockup fullscreen sprite at the top right on every game screen;
ignore the loose alternate. Reserve its space when sizing long account names.
Both account and leaderboard panels include the full white border and two
distinct dark bottom rows from the 127-row source panel.

## Account demo

- Remove Rate; put Account at the top of the home screen.
- Create username/password/confirm-password UI from the mockup. Password display
  uses asterisks. Username: 5–20 characters, at least five alphabetic letters,
  digits allowed, at most one underscore; no spaces, ?, *, ., : or !.
- Username identity is case-insensitive: capitalization variants log into the same
  account and cannot register separately. Passwords and confirmation remain
  case-sensitive. Preserve the registered username's spelling for display.
- Crop the complete 14-pixel-tall custom buttons, including their two dark bottom
  rows. Dynamic-width Account buttons retain the white border above those rows.
- Accounts exist only in page memory. No database, server sessions, cookies,
  localStorage or sessionStorage for this demo. Refresh clears account state.
- Crash-screen BEST uses the active temporary account, or a separate guest BEST
  retained across flights and menu visits until page refresh. Remove obsolete
  `flappy-best` and `flabby-guest` device
  records on load; a refreshed account with the same name must start at zero.
- Register logs in immediately, centers “Success!” for one second, then closes.
  Center “Username taken!” if a duplicate exists in the current page session.
- Logged-in top button shows the username and grows to fit on the pixel grid.
- Account/username toggles its open panel closed. When opened from the leaderboard,
  Back or the same top button restores that board and its scroll position instantly,
  without a fade or sound. Successful registration/login returns there too after
  Success. A fresh leaderboard visit still starts at the top. Logout returns home.
- Profile shows username, flights, high score, weekly top 10/5/1 counters. Account
  numeric display may reach seven digits. Back closes; Logout immediately logs
  out and returns home. Account UI has no black fade; hide home buttons.
  Successful registration/login plays the existing point sound once; logout plays
  die. Opening panels, editing fields and failed submissions remain silent.

## Weekly leaderboard demo

- Enable the existing leaderboard button; show fixed ranks 1–50, usernames,
  medals for ranks 1–4, and scores capped visually at 9999.
- Truncate long usernames with periods; never overlap columns. Logged-in player's
  row uses yellow text. Empty slots contain rank only.
- Sort score descending, then username alphabetically for ties; no shared ranks.
- Generate 20–30 random fake names and scores each refresh, in page memory only.
  Only logged-in users may submit actual runs to this demo board.
- Weekly results require ten distinct players with at least one completed run.
  Include days/hours/minutes/seconds countdown. Pick and document one consistent
  reset schedule: Monday 05:00 UTC, following the weekly tournament schedule in
  Supercell's Clash of Clans support documentation. This is a shared UTC reset,
  not a timezone-dependent device-local reset.
- Smooth vertical scrolling, supplied scrollbar art, reset scroll to top every
  time the board opens. Panels may widen moderately for widescreen.
- Scroll by swiping/wheeling the list or dragging the visible thumb only. Taps
  elsewhere on the right track do not jump or start dragging. Preserve the
  original one-row tips when shortening the thumb; shorten its body only.
- Leaderboard opening can use Play's swoosh. Back may use the existing fade and
  swoosh. Account success/logout sounds follow the rule above.

## Ready screen and input

Add Back at bottom left before the first flap; return to home. Hide it when
flight starts. Keep gameplay taps immediate, prevent page selection/scrolling,
and allow intended account text entry and leaderboard touch scrolling. Keep
physics and obstacle behavior unchanged across device sizes and orientations.
Cancel native long-press defaults on the game surface without delaying pointerdown
flaps. Sprite buttons retain native browser taps and trusted clicks; do not replace
them with synthetic touchend clicks. CSS and context-menu guards protect controls.
Clear stray document selections while retaining native account-field editing and
leaderboard scrolling.

Implementation: `public/session-demo.mjs` owns page-memory account/stat/weekly
rules, `public/ui-art.mjs` draws the supplied crops and font, and
`public/game-ui.mjs` controls panels and native editing/scroll input. Temporary
login compares a SHA-256 verifier kept only in page memory; it is not production
authentication or a substitute for bcrypt when real accounts are implemented.
Long top-button names wrap on exceptionally narrow frames instead of clipping.
