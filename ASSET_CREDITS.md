# Asset credits

Flappy Bird was created by **Dong Nguyen / .GEARS**. This browser build follows the supplied v1.3 video reference. The [additional bird-animation clip](https://www.youtube.com/watch?v=1vo4HPystfM) is used only to measure wing cadence and idle bobbing; no artwork or audio from it is shipped.

Original game graphics use the uploaded **Mobile - Flappy Bird - Miscellaneous - General Sprites (v1.3).png**, copied unchanged to `public/assets/flappy/official-v1.3.png`.

SHA-256: `e905c929c0de3d59c565d8903db7f3ca27cd78fa76212dcf14db2796d3b2ad7d`.

The yellow, blue and red birds, day/night backgrounds, ground, pipes, title, Get Ready instructions, Play/leaderboard buttons, copyright caption, large and result-screen number glyphs, Game Over heading, medals, all three sparkle sizes, NEW indicator, and scorecard are cropped directly from that sheet. Rate is no longer displayed.

The tab icon, `public/assets/app/favicon-yellow.png`, uses the yellow bird's
middle-height wing pose at atlas rectangle (6, 982, 34, 24). Nearest-neighbor
scaling gives each original 1x1 art pixel a 3x3 block, centered on a transparent
64x64 canvas. The user's example image is used only to identify the pose.

The account/leaderboard demo uses the user's **FLAPPY BIRD MODIFIED SPRITES.png**,
copied byte-for-byte to `public/assets/ui/custom-sprites.png`. The matching
`.aseprite` source is preserved in the repository. Its source pixels are half
the old atlas size, so new UI canvases display each source pixel at two gameplay
world pixels before the shared viewport scale. Panels extend the supplied flat
fill/borders while keeping corners and glyphs on the pixel grid.

The alphabet, digits, punctuation, narrow Back button, account/login/register/
logout graphics, four rank medals, fields and scrollbar are crops from that
sheet and its embedded mockups. Font background pixels are masked transparent
so the supplied glyphs work over brown fields. Highlighted usernames use the
mockup's exact yellow (RGB 255, 228, 0). No AI-generated artwork, external fonts
or downloaded UI graphics are used. The cog and green checkmark are omitted.

The fullscreen button uses the in-mockup rectangle (565, 260, 13, 14) from the
updated supplied sheet, not its loose alternate version. Panel crops include
all 127 source rows, preserving the white border and both dark bottom rows.

The user supplied `wing.mp3`, `hit.mp3`, `die.mp3`, `swooshing.mp3` and `Flappy_Bird_Point_Sound.ogg` in `data/sound effects/`. They are copied byte-for-byte to `public/assets/audio/`. No sound was downloaded from another game project or generated. The reference recording is used for timing analysis only and is not shipped.

`point.wav` is a 48 kHz, stereo, 16-bit PCM conversion of that same supplied Ogg
recording for mobile compatibility, retaining its full timing and sound. The
original Ogg remains in the repository unchanged.

The reference video's recording overlays and watermarks are not part of the game and are not reproduced. The leaderboard button opens the temporary in-game weekly board without opening an external service.

Difficulty level 3 uses the same official green pipe crops, including the opposing upper/lower banks. Numeric section layouts and movement behaviors reference the supplied [High Score 999 video](https://www.youtube.com/watch?v=YHH2101OFfI). Sections are shortened and aligned for playability; staggered stationary roofs cover displaced floor groups, with continuous fixed-speed floor tracks with predictable reversals, three-pipe staircases, a separately measured stationary diagonal tunnel (48–51 s), ceiling-reaching one-pipe exit overlaps, and varied bird-relative leftward approaches with one high bird-speed follower and a compact rising-floor ending. No images, sounds, colored pipes, flowers, Mario or other assets from that recording are shipped, and no AI-generated assets are used.
