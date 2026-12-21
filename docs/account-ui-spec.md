# Pending account and leaderboard UI

Implementation follows the assignment's deployed-stage verification. These notes
preserve the user's feature request while deployment setup is being completed.

## Supplied artwork

Use `FLAPPY BIRD MODIFIED SPRITES.png` and its embedded mockups. Its true 1x1
pixels replace the old sheet's 2x2 pixels, so compensate uniformly for scale.
Use the supplied character box as a font. Use the narrow Back button marked by
the green check, excluding the check itself. Ignore the cog. No generated art.
New UI spacing, button widths and text centering must follow the pixel grid.

## Account demo

- Remove Rate; put Account at the top of the home screen.
- Create username/password/confirm-password UI from the mockup. Password display
  uses asterisks. Username: 5–20 characters, at least five alphabetic letters,
  digits allowed, at most one underscore; no spaces, ?, *, ., : or !.
- Accounts exist only in page memory. No database, server sessions, cookies,
  localStorage or sessionStorage for this demo. Refresh clears account state.
- Register logs in immediately, centers “Success!” for one second, then closes.
  Center “Username taken!” if a duplicate exists in the current page session.
- Logged-in top button shows the username and grows to fit on the pixel grid.
- Profile shows username, flights, high score, weekly top 10/5/1 counters. Account
  numeric display may reach seven digits. Back closes; Logout immediately logs
  out and returns home. Account UI has no sound or black fade; hide home buttons.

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
  reset schedule before implementation; do not assume a universal game schedule.
- Smooth vertical scrolling, supplied scrollbar art, reset scroll to top every
  time the board opens. Panels may widen moderately for widescreen.
- Leaderboard opening can use Play's swoosh. Back may use the existing fade and
  swoosh. New account UI otherwise remains silent.

## Ready screen and input

Add Back at bottom left before the first flap; return to home. Hide it when
flight starts. Keep gameplay taps immediate, prevent page selection/scrolling,
and allow intended account text entry and leaderboard touch scrolling. Keep
physics and obstacle behavior unchanged across device sizes and orientations.
