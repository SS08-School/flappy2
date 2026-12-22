# Project proposal

Flappy Bird style fangame by Sebastian Szeliga and Joel Ramirez.

The minimum proposal is a playable Flappy Bird game with obstacles, score tracking,
accounts and a leaderboard. The original proposal also considered health, powerups,
unlockable outfits, achievements and increasing difficulty. Those are historical
ideas, not authorization to add them: the user subsequently requested original
gameplay and supplied assets, followed by three specific difficulty stages.

Current scope: preserve the existing game, implement the user's account and weekly
leaderboard mockups using their modified sprite sheet, and keep all new accounts
and demo leaderboard data temporary in the current page only. Refresh must delete
that test data. Real authentication and database work are not authorized yet.

# Assignment rules

- One group member creates a public GitHub repository and Vercel project and adds
  the other group members as repository collaborators. Do not assume invitations
  or deployment verification are complete without evidence.
- The server entry point is `server.js` in the repository root. Static files are
  in `public`. `api/index.js` only adapts that handler for Vercel.
- The front end uses plain HTML, CSS and JavaScript. No frameworks.
- Keys and configured passwords are read from environment variables and are never
  written in code. Never commit `.env` or other files containing secrets. Passwords
  entered in the temporary test UI must never be persisted or logged.
- Each task ends with a commit and a push. Work on `main` in this chat. Leave
  `Flappy-Bird-Original-Mobile-Version-11-23-2026` unchanged.
- For real database or account features, read the database connection string from
  `process.env.DATABASE_URL`; parameterize every SQL query; hash passwords with
  bcrypt; store sessions in the database, never server memory. The page-only fake
  account demo must not be presented as real authentication.
- Assignment milestones are deployment, server route, application features and
  advanced features. The user clarified on December 21, 2026 that these are
  submission requirements, not a gate blocking local feature development.
  Continue authorized implementation and local verification without waiting for
  a Vercel deployment. Record deployment/manual verification honestly as pending.
- The group manually tests the deployed site when ready and can supply browser
  console errors and Vercel logs for debugging. Do not require this before local work.
- Verify all behavior manually. Automated checks supplement manual verification;
  they do not establish that the deployed site was manually tested.
- Every group member must be able to explain any part of the code. Keep the code
  straightforward and maintain architecture and testing notes.
- Record three prompts that worked and one error made by Codex for the report.
  Do not invent outcomes or mark pending checks as passed.

# Game and asset constraints

## Service and data constraints

- Use free plans only. Never enter credit card details, enable paid features or
  subscribe to paid APIs/services. Free public APIs are allowed; keep any API
  keys on the server in environment variables.
- Use Vercel Hobby only for this personal, non-commercial school project.
- Keep keys, passwords and database URLs in environment variables and a local
  ignored `.env`, never tracked files. `.env.example` may contain placeholders.
- Do not add file-upload features. Reference images by URL, including the
  existing supplied images served from the repository's static asset URLs.
- Do not collect sensitive personal data such as home addresses, phone numbers,
  payment information or health information.
- Use fake test credentials; never use a real password to test another group's
  application.

## Game behavior

- Use the uploaded official sprite sheet and the user's modified sheet only. No
  AI-generated or third-party artwork. Source mockups may supply missing crops.
- New sheet pixels are half the old sheet's size. Account for that when drawing
  new UI so existing sprite sizes do not change; align new UI to its pixel grid.
- Preserve aspect-independent obstacle geometry, physics, timing and input
  responsiveness. Use one common pixel scale for gameplay and UI. Desktop
  landscape width is capped at 16:10; phones fill their viewport in either
  orientation. Portrait phones enlarge all sprites together toward the supplied
  iPhone reference's 512px scene and full 112px ground, with at least 256 native
  pixels of width for complete controls. Camera framing surrounds the unchanged
  obstacle route; outer ceiling/floor follow the visible playfield. No forced
  fullscreen on taps.
- Preserve the user's detailed mockup requirements in `docs/account-ui-spec.md`.
- While testing accounts are active, all scores are page-only, including the
  crash-screen BEST. BEST belongs to the current temporary account; guests retain
  a separate BEST for the current page session, including replays and menu visits.
  Refresh deletes accounts and scores even if the same
  username is registered again. Never restore the old device-wide score records.
- Do not reintroduce proposal powerups, health, extra game text or other removed
  mechanics. Do not alter unrelated gameplay while implementing assignment setup.
