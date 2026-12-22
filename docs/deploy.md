# Publish Flappy Bird Versus

The application is prepared for a personal, non-commercial Vercel Hobby project.
Use free plans only, never enter a credit card, and stop if a step requires a paid
upgrade. Publishing is pending until Vercel is connected and deployment succeeds.

1. Sign in at https://vercel.com/new with the GitHub account that owns
   `SS08-School/flappy2`. Select the free personal Hobby plan if prompted.
2. Import `SS08-School/flappy2`. If GitHub requests app access, grant access only
   to this repository. Account creation and access authorization are user steps.
3. Set the project name to `flappybirdversus`, framework preset to Other, root
   directory to the repository root, and production branch to `main`.
4. Keep the checked-in `vercel.json` configuration: no build command and static
   output in `public`. Do not select `public` as the repository root; the root
   `server.js` and `api/index.js` adapter must remain available to the deployment.
5. Leave environment variables empty for this page-only demo and deploy. The
   intended address is https://flappybirdversus.vercel.app; verify availability
   in Vercel before claiming that address. If it is taken, ask the user which
   alternative name they want.
6. After deployment, verify the public link while signed out. Check Play, flap
   input, audio, the worker, all three difficulty stages, portrait/landscape,
   account registration/login/logout and leaderboard scrolling. Check the browser
   console and failed network requests. Record the actual URL and result in
   `docs/assignment-report.md`.

After the GitHub integration is connected, pushes to the production branch deploy
updates automatically. Keep working on `main`; leave the mobile backup unchanged.

Accounts and demo rankings reset on refresh and are not shared between visitors.
This is not real authentication yet. There is no file-upload feature: the game
loads images from static asset URLs. Do not collect sensitive personal data.
Future server keys and database URLs must use environment variables and a local
ignored `.env`. Never commit secrets or use real passwords for testing.

References: [GitHub deployment](https://vercel.com/docs/git/vercel-for-github),
[Hobby plan](https://vercel.com/docs/plans/hobby),
[Node.js functions](https://vercel.com/docs/functions/runtimes/node-js).
