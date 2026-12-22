# Flappy Bird Versus

Flappy Bird v1.3 movement and graphics based on the [supplied gameplay reference](https://www.youtube.com/watch?v=8nJhk_u4krI), using the uploaded official sprite sheet and supplied sound effects. The menu and every run independently choose an official yellow, blue or red bird. Difficulty level 3 randomly selects frame-traced video chunks. Recording watermarks are omitted.

## Run

With Node.js 18 or newer:

```sh
npm start
```

Open **http://localhost:3000**. `npm run dev` restarts the server on source changes. There are no package dependencies.

The assignment entry point is root `server.js`; `server.mjs` retains compatibility
for earlier imports. Project rules and the proposal are in [AGENTS.md](AGENTS.md).

## Assignment deployment and verification

One group member must import `SS08-School/flappy2` into their Vercel account,
create the project from `main`, and add the remaining repository collaborators.
Use `flappybirdversus` as the Vercel project name. The intended address is
`https://flappybirdversus.vercel.app`, subject to availability and deployment.
The repository stays named `flappy2`; the browser tab and installed app use
Flappy Bird Versus. The existing in-game logo stays as supplied until the user
uploads their revised artwork.
Follow [the free-plan publishing steps](docs/deploy.md). No credit card, paid
service, API secret or environment variable is needed for this temporary demo.
The checked-in `vercel.json` uses `public` as the static output and routes other
requests through `api/index.js`, which re-exports the root server handler. The
function bundle explicitly includes `public/**` for the server's file reads.
Use the repository settings; no build command or application secrets are needed
for this existing static game. Do not set a custom Output Directory in Vercel
that contradicts the repository configuration.

The configuration follows Vercel's [Node.js handler documentation](https://vercel.com/docs/functions/runtimes/node-js)
and [function configuration](https://vercel.com/docs/project-configuration/vercel-json).
It is prepared locally, not proof of a successful Vercel deployment.

The group must manually verify the deployed page for the assignment. The user
clarified that this is not a gate blocking local feature development. Confirm
that the game opens, sprites and sounds
load, Play/flaps work, the obstacle worker loads, rotation/resizing works, and
DevTools shows no failed requests or console errors. Confirm an unknown URL gives
404. Record the deployment URL, commit, tester and result in
[the development report](docs/assignment-report.md). Supply browser console errors
and Vercel logs here if anything fails.

The temporary account and leaderboard behavior is recorded in
[the UI requirements](docs/account-ui-spec.md). The demo is implemented entirely
in page memory. Future real authentication must use bcrypt, parameterized SQL,
`process.env.DATABASE_URL` and database-backed sessions.

## Temporary account and weekly leaderboard demo

Account at the top of the menu opens registration/login. Usernames are 5–20
characters, contain at least five ASCII letters, allow digits and at most one
underscore, and reject spaces and all other punctuation. Usernames are
case-insensitive for registration and login; passwords and confirmation are
case-sensitive. Passwords display as
asterisks. Registration logs in, shows Success for one second and closes the
panel. The username button opens statistics; Logout immediately returns home.
Clicking Account/your username again closes its panel. If opened from the
leaderboard, Back or that same button returns to the board instantly and keeps
your scroll position. Closing and freshly reopening the board still starts at
the top.
Passwords are never sent to the server or stored in browser storage. A temporary
SHA-256 verifier exists only in page memory for this demo, not real authentication.

The weekly board starts with 20–30 randomized fake players on every refresh.
Logged-in completed runs update the board and appear in the mockup's yellow.
There are always fifty rank slots, medals for ranks 1–4, alphabetical username
tiebreaks and a four-digit score display capped at 9999. Profile statistics cap
visually at seven digits. The board scrolls by touch, wheel or its supplied thumb
and always reopens at the top. Weekly awards require ten distinct players with a
completed run. Reset is **Monday 05:00 UTC**, matching the weekly tournament reset
documented by [Supercell](https://support.supercell.com/clash-of-clans/en/articles/legend-league-matchmaking-3.html).
Top 10/5/1 counters update at an eligible reset while the page remains open.

Refreshing deletes all fake accounts, login, account stats and generated demo
entries, then generates a new demo board. This intentionally provides no real
shared accounts, cross-device leaderboard or permanent weekly rewards yet. The
crash-screen BEST uses the current temporary account's high score, or a separate
guest BEST retained for the current page session. Replays and menu visits do not
clear it; refresh does. Older device-wide BEST records are removed
when the page loads. Ready has a bottom-left Back button, placed at the safe bottom
of the ground on mobile, which disappears on the first flap. Successful registration/login plays
point, and logout plays die. Other account-panel actions remain silent; leaderboard
and return-to-menu transitions use the existing swoosh/fade. Every visible new
glyph, panel and button comes from the supplied modified atlas and its mockups.
Custom buttons retain the full white border and both dark bottom rows, including
the dynamic-width username button. The supplied OK sprite is unused; Menu was
used in an earlier build and removed when matching the v1.3 icon-button layout.
UI layout scales before painting, avoiding the blurred intermediate layer created
by scaling a parent transform. Canvases use crisp nearest-neighbor display
sampling at fractional sizes, with a pixelated fallback for older browsers.
Rotated sprites can still have a thin rasterized edge; the supplied artwork,
world dimensions, physics and input timing remain unchanged.

## Controls

Select Play, then click or tap anywhere, including the black bars, or press Space/Up/W to flap. **Escape does nothing and never resets the run.** Account and leaderboard are part of the game UI; Rate is removed. Sound unlocks on interaction; the idle bird animation is silent.

The top-right fullscreen sprite (the version inside the supplied mockup) or plain F11 explicitly toggles full-document fullscreen with `navigationUI: "hide"`. Play and flap taps keep normal windowed behavior. The button remains available on menus, panels, Ready, flight and results, and never also flaps. Long account names wrap before reaching it. The canvas receives focus on entry. Unsupported/blocked requests retain native F11 behavior (after a rejected request, press F11 again). Escape keeps its browser fullscreen-exit behavior and never resets the run. Some mobile browsers do not support page fullscreen; opening the installed Home Screen app is their browser-free option. The existing fullscreen manifest and iOS standalone metadata support this without locking orientation. Selection, page scrolling, drag, callouts and Tab navigation remain disabled.

Switching tabs or apps does **not** pause a flight. Background timer ticks continue physics; if the browser freezes those callbacks, elapsed time is simulated before accepting input on return. Rendering stops while hidden. Time away cannot rescue a bird that would already have crashed.

The supplied point recording has a PCM WAV runtime copy so mobile playback does not depend on Ogg decoding. Gestures also resume interrupted mobile audio contexts before applying a flap. High-density touch displays use a maximum 1.5x backing canvas (desktop remains up to 3x), reducing canvas pixel work by 75% compared with 3x. Sprite/world sizes, physics and the 240 FPS maximum are unchanged. Rendering reuses each level 3 pipe pose for both culling and drawing.

A visible physical press restores the game’s focus state even if the browser sends its focus event later. Ready-screen taps during the transition are retained and applied when the fade finishes. Flap impulses still apply inside the input handler at the event timestamp, independent of render rate.

Game surfaces cancel native long-press gestures at touchstart in addition to the
CSS selection/callout rules. Sprite buttons retain native browser taps/clicks;
there is no synthetic touchend click replacement. Flap input still uses immediate
pointerdown. Stray document selections are cleared. Account fields retain native
keyboard/caret editing, and the weekly board retains native touch scrolling.

The leaderboard's empty scrollbar track ignores taps. Only grabbing its visible
thumb starts a drag; list swipes and mouse-wheel scrolling remain native. The
short thumb preserves the supplied top and bottom pixel tips at full height,
with only its middle shortened.

## Reference measurements

The obstacle route uses the same **288 × 384** reference measurements and generation floor at y=336 on every device. Every sprite, including the bird, Tap tutorial and custom Back button, uses one common display scale. Laptop/desktop and landscape framing retain the smaller of viewport width/288 and height/384. Portrait phones enlarge that scale toward a 512px-tall scene, retaining at least 256 native pixels across so the complete scorecard and button row fit. They show the original 112px ground sprite, about the lower fifth of a tall phone, rather than a thin strip below excess sky. Pipe heights, gaps, motion rails, speed and timing stay unchanged. Desktop landscape width is capped at **16:10**; phones fill their entire viewport in portrait and landscape. Extra-wide phones reveal more behind the bird while retaining the same approach distance ahead. Rotation refits the camera without pausing, restarting, moving the bird vertically or refitting obstacles. Artwork is never stretched along one axis or independently shrunk to fit the UI.

Continue development on `main`. The `Flappy-Bird-Original-Mobile-Version-11-23-2026` branch preserves the original mobile version and must remain unchanged.

| Element | Native measurement |
| --- | --- |
| Bird / pipe width | 34 × 24 / 52 px |
| Foreground ground | 48 px in laptop/landscape framing; full 112 px in portrait phones. Generated obstacles retain y=336 as their reference floor. |
| Pipe speed / spacing / gap | 120 px/s / 156 px / 100 px |
| First pipe | Starts offscreen on the first flap, 426.48 native px ahead of the bird, based on the maximum 16:10 world |
| Simulation | 60 Hz steps, with fractional steps at exact input times |
| Rendering | Display refresh rate, capped at 240 FPS; fractional-step bird/pipe previews and continuous ground scrolling |
| Flap impulse / gravity | −330 px/s / 1100 px/s², fitted from the recorded flight arc |
| Large score | Centered at y=18, official 24 × 36 glyphs |
| Result score | Separate official 14 × 20 glyphs (10 px wide for 1) |
| Title / Ready / Game Over | Native y=86 / 84 / 68 |
| Result card | Native x=25, y=130 including its shadow |
| Buttons | Native x=20 and 152, y=276 |

The skyline is stationary; ground and pipes move at the same speed. Day and night backgrounds use matching interior sections of the uploaded atlas with a 22-pixel overlap, so clouds, buildings and bushes join seamlessly without altering the artwork. The menu is permanently daytime, with an independent day/night choice for every run, including the first. The title uses original Play, leaderboard and copyright graphics plus the supplied custom Account button. All visible words and digits come from the supplied sheets.

The ground scroll wraps at the atlas's 24-pixel pattern repeat, overlapping matching repeats in wider views to prevent seams. Touching the top edge ends control and triggers the hit/death fall, just like a pipe collision.

The opening pipe has no spawn delay. Its initial distance is fixed using the original 16:10 reference view, placing it offscreen in every supported view, including extra-wide phones. The first point arrives about 3.67 seconds into the run at every supported aspect ratio; later pipes follow every 1.3 seconds. Following pipes are queued a full spacing ahead of the shared start edge, so they always exist before entering the visible screen. Resizing preserves each pipe's distance from the bird.

## Difficulty levels

**Level 1** is the unchanged original pipe layout: fixed 120 px/s travel, 156 px spacing and 100 px gaps. Classic heights are sampled continuously across the original 100–236-pixel center range, with bounded resampling against the last two heights to reduce near-repeats and alternating patterns. **Level 2** starts at score **5** and lasts for exactly **four pairs**: the original 120 px/s travel and 156 px spacing. All sets share a faster constant vertical speed of 36 px/s and the same full 100–236-pixel center-height range. Independently randomized phases choose their starting heights and directions. Neighboring phases reject close following and exact mirrored motion, while all four sets stagger their upper and lower reversal times. Same-direction movement remains possible at distinct heights. Each entire pair reverses at the common rail endpoints; its 108-pixel opening stays constant. Complete caps remain visible at both travel limits. Moving pairs translate fixed full-size sprite crops together on the device-pixel grid, avoiding fractional crop changes that made the vertical artwork shimmer. Buffered flight checks replay 48 seeded four-pair passages from three entry heights through real engine collisions with original physics and at least 200 ms between flaps. **Level 3** starts at score **9**. Test thresholds are `LEVEL2_TEST_SCORE`, `LEVEL2_TEST_LENGTH` and `LEVEL3_TEST_SCORE` in `public/difficulty.mjs`; levels after 3 are not implemented yet.

Level 3 always opens with a flat, short three-pair upright tunnel, using the normal 55-pixel tunnel pitch. Its height is deliberately offset from the last classic gate, with a short 172-pixel transition spacing. The catalog contains **21 formations** measured against complete sequences from the [High Score 999 video](https://www.youtube.com/watch?v=YHH2101OFfI), including the rising trio followed by uneven fixed gates (15–18 s), the stationary roof and moving floor groups (18–23 s), and the diagonal tunnel with its downward overlay exit and opposing floor tips (48–53 s). Every roof formation follows a six-column enclosed descending approach: its uneven enclosed openings descend by 70 native pixels overall and feed directly into the rising floor bank. The approach has independently irregular roof and floor tips instead of six consecutive stair steps. A short flap-release space avoids an empty handoff. The roof silhouette and the returning pair with synchronized endpoints are retained; intentional three-pipe groups share their speed and phase, while independent gates retain varied speeds.

Ordinary flat and high/low tunnels contain three pipe pairs, while the irregular short tunnels contain four. The high/low formations change direction instead of making miniature staircases. Irregular tunnel floors are mostly uneven; only one of four profiles contains a brief two-step floor run. Roofs use independently uneven heights with small random offsets and never form staircases. Their gaps vary, with at least 108 native pixels of clearance, instead of keeping both walls parallel. Rare long variants keep nine columns plus the downward overlay exit. They include an approximately 100-pixel floor drop, with the roof following two columns later to leave a usable turning window; the reverse variant opens the roof two columns before a similarly large floor rise. Small uneven changes interrupt the ledge's surrounding steps. The geometry stays inside the ceiling and ground limits without flattening the route. All ordinary columns use the existing 55-pixel pipe pitch, and height connectors align the incoming passage.

Most vertical pipes use constant-speed rails, with predictable reversals and full travel preserved during ground fitting. The roof formation uses a staged ascent: the leading trio rises steadily from offscreen and stays extended. Its three posts share the same speed around 12 native px/s, start time and endpoint. The upright rising trio likewise shares one 42 native px/s rail, including both reversal times, so neither trio drifts out of alignment. The following pair is already rising when it first becomes visible, with synchronized start, peak and low-endpoint times. The right pipe travels farther and therefore moves faster on both legs: about 58 versus 50 px/s upward and 84 versus 72 px/s downward in the baseline profile. Both reverse together without holding at the peak. Three bounded profiles vary the speeds and timing while preserving those roles. A fixed third floor pipe follows the returning pair; their final caps form three regularly spaced short saw teeth, stepping upward by 12 native pixels per pipe. The stationary roof consists of one long leading diagonal pipe, the restored intermediate shaft connecting it to the bank, and four pipes forming a clean stepped slope. The recording’s manual initial pause is excluded from the motion timing. All roof variants share a cooldown of six complete intervening sections; brief rising-floor interludes do not shorten it. Relative scroll-compensated positions are checked against the recording.

A separate **descending-pursuit** formation follows the fast downward stroke in the restored 32–34-second clip: one full gate travels through 152 native pixels at approximately 210 px/s. It can appear only after five final chunks, and seven complete chunks must pass before another occurrence. Its full lower cap remains visible even at the bottom of the stroke.

The retained descending-pursuit obstacle is separate from the new **tunnel-plunger**: a seven-column tunnel starts with wider, unevenly elevated openings, narrows through a 120-pixel guide, and enters one descending gate with a 140-pixel opening moving at 210 native px/s, then slows to 60 px/s as the bird exits into a lower tunnel. The guide and actual moving entry share the same center, with ten native pixels of extra space above and below the guide. The vertical rail spans 128 pixels, reserving more room for the player while keeping both caps visible. This authored lead-in is not widened around the moving pipe’s neutral pose. Its gap moves downward throughout the full crossing instead of reversing while the bird is inside. It is excluded from the first five chunks and has a seven-chunk repeat cooldown. Additional short shaky formations remain disabled. The director retains five-chunk repeat exclusion, avoids nearby matching motifs where possible, and excludes left-moving sections and the fast downward passage from the first five level 3 chunks. Occasional ten-pair long tunnel variants are scheduled roughly every 7–9 chunks, with reserved roof approaches sometimes shifting the actual interval. Ordinary sections continue with the same three-native-pixel gap used inside tunnels, measured after the full visible shaft footprint. Height-connecting gates use the same 55-pixel pitch, removing the wider spacing that previously exposed section boundaries. Accelerated approaches and closing-floor interludes retain their specific safety reservations. Handoffs use the outgoing opening at the exact next-pipe arrival time. If its overlap with the following entrance is too narrow, ordinary official pipe pairs bridge the height difference through uneven, independently shaped openings. Static turns retain extra room for their larger elevation changes. Moving formations use the original 124-pixel entrance-guide opening, with their first and last guides aligned to the neighboring openings instead of widening the gap. Moving entrance guides travel together with their first gate. Resizing preserves the queued exit and every pipe’s vertical geometry unchanged.

Single upper diagonal overlays extend to the ceiling and draw over ordinary shafts, crossing at most the last roof pipe. Their position is adjusted to leave the entire rear cap uncovered; the queue reserves their full resulting footprint. Diagonal tunnels are stationary, with an elevated, enclosed zigzag between uneven 45-degree tips. The floor shafts extend farther into the former broad pockets; ceiling fitting keeps every complete top cap at least 12 native pixels below the screen edge. The last floor is lower, opening a downward turn under the long foreground roof pipe. The rear roof shaft remains visible beyond the far side of that overlay. One long floor shaft slopes into the ground and a short opposing tip comes back out, with a three-native-pixel gap at the ground seam. The higher variant tightens and elevates the route further. Timed full-strength flap searches verify the actual corridor and both joins, rather than requiring room to flap from every arbitrary point.

Full left-moving sections contain four or five varied-height approaches. A separate short section contains two or three approaches and omits the follower. Both lengths share a cooldown of five complete intervening sections. Their 100-pixel vertical openings match level 1, with 156-pixel authored approach spacing. Each regular approach samples a continuous extra speed between 22 and 76 native px/s. Rear regular gates run at least six px/s slower than the one ahead, preserving different visible velocities instead of catching it and matching its speed. Spacing before the fast follower is calculated from the preceding gate’s sampled speed, with a minimum of 176 pixels. Entrance guides now move with the left-moving section. They start farther offscreen to preserve the incoming route, and never hold the convoy behind a stationary connector. Their fixed world-space run-in reserves enough separation for the preceding section to leave the rear view before an accelerated gate catches it. Unrelated formations always retain ordinary world scrolling; there is no transfer of rush motion to another chunk. **Only its final moving pair follows the bird**: its high opening is near native y=104, its extra approach speed is 96 px/s versus the slower sampled approach ahead, and it matches the bird’s actual x for 1.1 seconds before returning to ordinary world scrolling, without a second accelerated leftward burst. Earlier pairs do not follow. Normal approach speeds and heights vary, and all approach motion is active before entering the largest supported viewport. A faster rear pipe matches the preceding gate if needed to preserve clearance.

The fixed-top, rising-bottom gate is now an occasional standalone interlude between chunks, including sometimes before a left-moving section. It is not a mandatory ending. Its exit uses the same three-pixel seam as adjoining tunnels instead of leaving a 24-pixel break. Only its bottom pipe rises, steadily at 24 native px/s, continuing after the bird passes and never retracting. The opening is about 100 pixels at the crossing and narrows to 88 pixels half a second later; it continues closing offscreen, then holds its final position. Interludes do not count toward the five full sections required between left-moving chunks. Handoff planning uses accelerated rush arrival times rather than their original spawn positions. Scoring, collisions and rendering share the same bird-relative transforms, including after resizing. These speeds and phases are fitted to the footage and playability checks, not recovered source constants.

Long shafts extend using alternating reflected crops of the official shaft, joining matching end rows with no stretched single-row splice. All upper caps retain at least 12 native pixels of ceiling clearance across their complete movement. Lower pipes retain the full 26-pixel cap and at least 24 native shaft pixels above ground; the following roof pair may return to eight shaft pixels and the two fast vertical obstacles may approach within two shaft pixels. Static adjustments follow the shaft direction. Straight stationary banks share their floor and roof corrections, preserving equal-length tips and intentionally varied silhouettes instead of clamping individual pipes into isolated outliers. Moving rails retain their full configured distance and speed, and these bounds do not change when the display rotates. Ordinary vertical gates retain at least 100 native pixels; the rising-floor interlude tightens to 88 pixels as the bird exits and continues closing after it leaves.

Level 1 ends on the fifth point, level 2 occupies the next four scoring pairs, and level 3 begins on the ninth point. Level 3 is queued ahead of time after the fourth level 2 gate, with a short 172-pixel transition spacing. The first three-pair tunnel has a clear height change from the final moving opening at its predicted crossing height and contains no diagonal or moving posts. The switch does not replace visible obstacles or restart the spawn clock. Level 3's measured horizontal travel is 118 native px/s. Rendering, collisions and scoring share the same transforms and freeze on impact. All images remain native-width crops of the uploaded green pipes; no other graphics or controls are added.

The source timestamps in `public/level3-chunks.mjs` identify each reference behavior. Geometry is aligned and shortened for this project, with playability corrections, rather than presented as pixel-exact recovered game code. The earlier warped perspective samples are excluded. The reference's 400-pixel ground is aligned to the fixed y=336 gameplay ground without stretching sprites.

Pipe translations align to physical canvas pixels after viewport scaling, keeping nearest-neighbor sprite edges and shading from shimmering as fractional offsets change. This rounds by at most half a device pixel and retains the original collision coordinates.

Rendering uses `requestAnimationFrame` with a 240 FPS ceiling. Lower-refresh displays run at their available rate. Drawing previews the unsimulated fraction of the next fixed step using the current flap velocity, instead of blending past positions a full step behind. The preview stays within the screen and never changes physics, collision tests, scoring or difficulty. Keyboard and pointer inputs apply immediately and appear on the next displayed frame. Tab and Shift+Tab are prevented from moving focus or triggering a game action; the canvas and Play button are removed from the Tab order. The browser and monitor determine the actual achievable frame rate.

Input handlers use the browser event’s press timestamp when available, so queued input is not treated as extra falling time before the flap. Stale timestamps are clamped to the last committed state, and foreign-clock timestamps safely fall back to the current time. Handlers synchronize the simulation to that event time, commit any pending fraction with the old velocity, then apply the full flap impulse immediately. Pre-key time cannot weaken a new flap after a slow frame. Fractional steps compose to the same original 60 Hz flight arc; the render limiter only controls drawing. Rendering samples the current clock inside the animation callback, so an older queued callback timestamp cannot delay a newly handled flap or the first frame after focus returns. Small timestamp jitter is tolerated without dropping a refresh. Hidden tabs and unfocused windows pause without building up catch-up time. There is no debounce or intentional jump delay; browser scheduling and hardware still determine physical input-to-display latency.

Obstacle fitting runs in a module Web Worker on supported browsers. Input handlers and animation frames only request and collect prepared geometry, several seconds before it reaches the bird. Delayed replies are translated by the exact world distance and camera shift since the request, preserving positions and movement phase through rotation. Replay rejects stale replies from the previous run. Browsers without working module workers retain the existing generator as a fallback. Only the fullscreen sprite or explicit F11 requests fullscreen. Display-size changes reset the render deadline after replacing the canvas surface; pending background simulation is resolved first. The game requests low-latency canvas presentation where supported.

The official NEW badge already matches the supplied screenshot at native (166, 189), two pixels left of BEST. It is shown only after beating the previous best, not tying it.

Screen changes fade through black. The Game Over heading, slide-up card, score count-up, medal and buttons appear in the reference order. Numeric timings are measured from a compressed 30 fps recording, so they are approximations rather than recovered original source constants.

The additional [bird-animation reference](https://www.youtube.com/watch?v=1vo4HPystfM) shows a slower idle cycle (14 recorded frames, about 0.467 s) and a faster playing cycle (6 frames, 0.2 s). A tap restarts the raised-wing pose; a steep descent holds the middle wing. Idle bobbing repeats every 0.75 seconds and travels about eight native pixels peak to peak. These use the corresponding three official frames for each selected bird color; the recording supplies timing measurements only. The descent threshold and bob amplitude are fitted estimates from compressed footage. Collision capture uses the incoming flight angle and retains an already downward rendered pose. A flap rejected during pending collision motion cannot restart the flap presentation; upward impacts still retain their raised pose. The existing flash, rotation and result timings are unchanged.

Each actual flap plays wing, each passed pipe plays point, and a collision plays hit once. Pipe collisions add the falling death sound 0.2 seconds later; direct ground crashes only play hit. Play/replay transitions, the Game Over heading and the scorecard each play swoosh. The supplied files are copied unchanged into `public/assets/audio/`; playback skips leading padding, including 120 ms in the point recording. Web Audio preloads and decodes the files, supports overlapping flaps, and cancels active/pending sounds on replay. Missing audio support does not block gameplay.

The medal glimmer follows the supplied `17-57-55` capture: small, medium, large, medium, small official sparkle frames at 10 Hz. Each half-second pulse stays at one random position, then jumps to a new position around the medal. It starts with the awarded medal and is omitted for reduced motion.

BEST is page-only in testing mode. A refreshed account starts at zero even when
its username matches an earlier session. Same-page login restores only that
temporary account's score. Signed-out runs keep a separate in-memory BEST until
refresh, without saving it on the device. Temporary account
and leaderboard dialogs use the supplied custom sprites. There are no real accounts,
powerups, unlocks, extra lives, downloaded graphics or fonts. Existing ignored
database files remain untouched.

## Verify

Portrait fills the actual viewport height, including pipe shafts and the ground;
there are no separate decorative bands above/below a smaller game canvas. The
desktop landscape width is capped at 16:10; phones fill their full landscape width.
Gameplay and UI share one display scale. Portrait phones use the original mobile
scene proportions (roughly 512px tall, with the full 112px ground) and a minimum
256px width for complete controls. The same 384-unit obstacle route remains
centered above that ground. The outer ceiling/floor follow the visible playfield.
The supplied [gameplay reference](https://www.youtube.com/watch?v=HzvpOtyJYGs)
was checked around 0:02 and 0:05 for the common tutorial/player sprite scale;
its older artwork is not imported.
The [iPhone recording](https://www.youtube.com/watch?v=EQAlcVPXtB4) was also checked
at 0:20 and 0:50: its bird occupies roughly 6–7% of the recorded screen height and
the ground roughly the lower fifth. The portrait adjustment matches those
proportions with one scale for every supplied sprite; laptop framing is unchanged.
Mobile Account/fullscreen controls respect the top/side safe areas. Play and
Leaderboard sit close above the ground. Ready Back sits at the bottom of the sand,
clears the Home gesture inset, and stays outside the flight area. It retains the
same sprite size and disappears on the first flap. Other screens keep their
original foreground clipping.
The official score digits also clear the reported top safe area plus an eight-CSS-
pixel margin, rounded to the existing UI pixel grid. Safe-area-only changes update
the HUD without recreating the canvas or resetting input timing. Touch
devices use the supplied ground's exact sand color (`#ded895`) for the page
background, including any bottom inset that iOS paints outside the canvas. That
fallback color follows the same black scene fade and white hit flash as the canvas;
unchanged gameplay frames do not rewrite page styles.
The fullscreen sprite hides during active flights and falling, returning when the
run ends only if the browser supports page fullscreen. Mobile rendering uses an
opaque canvas capped at 1.5 backing pixels per
CSS pixel and caches the stationary skyline until its size or day/night changes.
Flaps still apply on pointerdown; rendering never waits for touch release.

The iPhone Home Screen app loads the same deployed URL. There is no service worker
or offline asset cache, and the server sends `Cache-Control: no-cache`. Code updates
arrive on a fresh page load after deployment; fully close and reopen an already
running Home Screen app to load them. No reinstall is needed for ordinary code
updates. iOS controls the Home indicator; this web app cannot force it to auto-hide.
Actual iPhone frame pacing and safe-area appearance still require device testing.
WebKit [bug 273336](https://bugs.webkit.org/show_bug.cgi?id=273336) reports missed
canvas refreshes on real touches, including iOS 26. This remains a possible source
of tap hitches even when input handlers and simulation respond immediately;
desktop emulation cannot prove that browser-level issue is gone on an iPhone.

```sh
npm test
```

Menu navigation reuses button bitmaps, skips unchanged control properties each
frame, and updates leaderboard rows only when their data changes. Performance
checks exercise repeated navigation and confirm that countdown ticks reuse rows.
Account audio checks cover successful registration/login, logout and silent failures.

The account model has dedicated checks for username rules, refresh isolation,
completed-run eligibility, ties, caps and weekly awards. For the isolated browser
interaction check, run `node tests/browser-server.mjs` and open
`http://localhost:3001/__qa?stage=complete` in a disposable browser profile.
`tests/browser-ui-check.mjs` drives this page with fake credentials and reports
its result in the hidden `#qa-result` element. The harness uses timer frames for
headless virtual time, is separate from gameplay timing checks, and is not served
by the production app. `stage=account`, `stage=leaderboard` and `stage=longname`
leave the corresponding view open for inspection.

A live production-queue regression runs eight seeded 75-second sessions with rotation, checks every prefetch for offscreen births and zero movement of existing pipes, and verifies that stationary chunks retain only ordinary scrolling. This catches the stale-boundary teleport/extra-motion regression that isolated chunk fixtures missed.

Additional regressions check delayed worker delivery during flaps and rotation, stale replay replies, worker failure fallback, synchronized intentional pipe groups and visibly varied independent gate/entrance speeds with full-lifetime separation, original moving-guide clearances, irregular transition roofs, and 72 buffered vertical-only flights into large turns from different approach heights and velocities. Checks also cover full rear-cap visibility under foreground overlays, the short three-pair stage 3 opener, continuous stage 1 height variety, and large mirrored ledges in rare long tunnels. Tight diagonal and roof-approach flight searches consider every physics frame while retaining their original flap intervals and safety margins. Checks cover the first-hit loss, delayed pipes, fixed spacing/speed, 60 Hz stepping, portrait sizing, Escape behavior, black-bar input, scene/result staging, official atlas integrity, audio delivery and events, audio unlock/cancellation, and stationary glimmer pulses. Passage checks cover compact tunnel-to-tunnel and connector spacing in both factory generation and the live engine queue, all 366 director-eligible formation joins, at least 80 native pixels of shared handoff opening, an engine-queue regression for the closing floor into the rising trio, and extreme-height portrait handoffs, alongside visible full-shaft separation of at least 2.9 native pixels for vertical pipes and 1.9 for diagonal banks at multiple movement phases, with explicit exceptions only for designated upper exits overlapping at most one preceding pipe, and simulated flights through every supported pairing and seeded long runs in landscape and portrait geometry, and rush height families and seeded continuous speed ranges. Additional checks cover guaranteed descending roof approaches, unchanged roof poses throughout their motion, direct low handoffs, every winding-tunnel profile/depth in buffered flights, preserved paired-wall shapes and section lengths, connector/rush separation, section-length variation, occasional interludes with continued upward motion after passage, synchronized roof-pair starts, peaks and stops at different speeds, motion at first visibility, the fixed third floor and regularly stepped saw silhouette, higher enclosed diagonal routes, minimum real-bird apertures and buffered timed flights through diagonal tunnels and their joins, full-lifetime rush separation for both lengths, the shared five-chunk cooldown, the plunger speed change, and alternate-finger/button-target input registration and delayed-delivery press timestamps for mouse, touch and keyboard, plus first-frame flap rendering after tab/window focus recovery and stale animation timestamps. All three floor-group profiles are flown through in portrait and landscape geometry. Elevator-tunnel flights also pass with at least 300 ms between flap presses and five native pixels of extra clearance in landscape and portrait geometry. Flight searches integrate the original 60 Hz physics, with at least 200 ms between flap presses; they do not teleport the bird or change its physics. Device checks compare seeded layouts, motion, collision results and live resize state across phone/desktop aspect ratios. Touch protections prevent selection, drag, callouts, context menus, pinch gestures and page scrolling. Client checks use DOM/canvas and audio test doubles; headless Chrome also verifies the fitted portrait and landscape screens.

`public/engine.mjs` contains physics, `public/assets.mjs` defines official crops, `public/game.js` renders the reference screens, and the presentation modules contain visual timing. See [ASSET_CREDITS.md](ASSET_CREDITS.md).
