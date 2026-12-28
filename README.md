# Project 2028

A personal, dark green and black CAT 2027 + UPSC CSE 2028 preparation workspace.

## Start on your Mac

Requires Node.js 20 or newer (22 LTS recommended for matching Netlify's configuration). No frontend dependencies or build are needed for local preview:

```bash
cd project-2028
npm run dev
```

Open http://localhost:5173 in your browser. This version uses **local browser storage** and has no cloud connection. Export a JSON backup before changing browsers or clearing browsing data. Stop the server with Ctrl-C. To run checks:

```bash
npm run check
```

Open the folder in VS Code using File > Open Folder, or run `code .` if you installed VS Code's shell command.

## Updating from the earlier version

Export a JSON backup before updating. Keep the same browser address and MongoDB configuration. The new source retains the existing storage keys and database schema. On first launch, the migration fills only empty default CAT subject lists with the new counts, renames DILR to LRDI, and leaves nonempty custom lecture records, UPSC progress, logs, tasks and mock results untouched. If you've previously added CAT lectures, adjust that category's count manually to your desired total; the upgrade will not overwrite it.

## Your starting data

- CAT 2027: target 99.8 percentile, personal score target 120. Editable dates and targets; no invented examination dates or mock scores. Quantitative Aptitude 90, LRDI 50, VARC 50: 190 CAT lectures, initially zero completed. UPSC GS and CAT progress are independent.
- UPSC 2028: 404 GS lectures, 46 previously completed, 358 pending, 895 lecture hours at 150 minutes per lecture.
- Art & Culture: 19 remaining from the combined 35-lecture course; Geography: 14 remaining from 44.
- Sociology is your optional, tracked separately; add the actual course topics/lectures.
- Default date-range schedules favour UPSC in January–February, shift focus to CAT from March, reduce UPSC in peak CAT months, then resume in December. The baseline projection from 1 January is 23 Dec 2027.
- All weekdays and weekends support 0–10 lecture slots. The initial schedules still follow your original 0–3 lecture pattern. Setting 10 slots with 150-minute lectures would represent 25 hours; the planner warns if slots exceed the daily study-hour goal but deliberately respects the capacities you enter. Forecasts are lecture-slot based, not a feasibility guarantee.

## Use the application

- **UPSC:** expand a subject to complete, rename, add, remove or reorder lecture groups. Marking a lecture complete does not automatically create study hours. The UPSC target, GS date forecasts, today's GS lecture plan and dedicated UPSC timer are on this page.
- **CAT:** track 190 preloaded lectures, add topics or coaching lectures, and track mock scores and percentiles. The editable CAT target and CAT-only study timer are on this page.
- **Settings:** edit base weekday capacities, date-range schedules and single-day overrides. Set a holiday to zero. Later-listed overlapping phases take priority, single-day overrides take priority over phases. A what-if calculator previews a fixed alternative schedule.
- **Overview:** four cards (UPSC GS completion, CAT completion, remaining GS lectures and remaining CAT lectures) and one overall timer. No exam targets appear here. The combined timer accepts a category and sums logged time once.
- **UPSC forecast:** projected GS completion dates update after changes. Once at least 14 days and 7 planned lectures exist in history, a pace estimate compares actual dated lecture completions with the schedule over up to the previous 28 days. Phase edits change that comparison; it is not an immutable history of old plans.
- **Timers:** the Overview timer can start any category; the UPSC/CAT page timers can start only their own categories. One shared, persisted session prevents double-counting; finish a different exam's running session from Overview before starting a new one. Start a single session on this device, pause, resume and finish to log seconds. Start/stop timestamps persist on refresh. A study session crossing midnight is apportioned to Indian calendar dates. Do not duplicate a timed session manually. Manual entries have duration/date, not exact intervals, so overlapping manual entries cannot be detected automatically.
- **Calendar:** day detail, monthly total time, annual heatmap and streak. Streak threshold is editable.
- **To-Do:** add, edit, complete or delete dated tasks and filter by status.
- **Data:** JSON export and validated restoration; CSV for study sessions. Backups replace the workspace, not merge it.

## Cloud deployment: MongoDB Atlas + Netlify

This app uses a framework-free HTML/CSS/JS frontend, a Node Netlify Function, and Mongoose. The frontend is under `public/`; the function is under `netlify/functions/`. This avoids a frontend build step and is easy to migrate into React or Next.js later. Cloud mode is single-owner, guarded by a long access password and a signed HTTP-only secure session cookie. It is not a multi-user authentication system.

### 1. MongoDB Atlas

1. Go to https://cloud.mongodb.com/ and create a project and database cluster.
2. Create a dedicated database user with a strong unique password and read/write permissions limited to a database named `project2028`.
3. Under Network Access, allow the outbound IP addresses used by your deployment. Atlas requires the host's IP to be on its network access list. Netlify's normal serverless outbound IPs may not be fixed; use a dedicated/static egress option if available. If choosing an all-IP access rule due to dynamic IPs, understand that this exposes the database endpoint to internet connection attempts; use TLS, a strong database password, least-privilege database permissions, and monitor access.
4. In the cluster's Connect > Drivers panel, copy the Node.js connection string and replace the username/password placeholders. Set the database path to `project2028`. URL-encode special characters in passwords. Do not share the actual URI with anyone or commit it to Git.

Mongoose creates the workspace collection automatically on the first authorized visit.

### 2. Push to GitHub

From the project root:

```bash
npm install
npm run check
git init
git add .
git commit -m "Initial Project 2028 study workspace"
git branch -M main
```

Create an empty **private** repository named project-2028 in GitHub, without initializing a README, then:

```bash
git remote add origin https://github.com/YOUR_USERNAME/project-2028.git
git push -u origin main
```

Do not commit `.env`; it is ignored. The included `.env.example` contains placeholders only.

### 3. Connect to Netlify

1. Go to https://app.netlify.com/ and import the private GitHub repository.
2. The included `netlify.toml` declares `public` as the publish directory and `netlify/functions` as the function directory. No frontend build command is needed. Netlify still needs to install the package dependency (Mongoose); direct drag-and-drop of only `public` is not sufficient for cloud mode.
3. Add three environment variables in the Netlify project settings. Make them available to the Functions/runtime scope and mark them as sensitive if the UI offers that option:
   - `MONGODB_URI` — the Atlas connection URI
   - `APP_PASSWORD` — a unique random password of at least 8 characters (longer recommended)
   - `SESSION_SECRET` — a different random secret at least 32 characters long
4. To generate random secrets locally on your Mac, run `openssl rand -hex 32` twice, and use separate outputs. Keep them in your password manager. Never put secrets in client JS or netlify.toml.
5. Deploy/redeploy. Open the resulting HTTPS Netlify address. Sign in with APP_PASSWORD. A signed cookie keeps this browser signed in for 90 days from login unless you log out, clear cookies, or change APP_PASSWORD or SESSION_SECRET. The app initializes with your real historical lecture counts.
6. Verify cloud storage: mark one lecture complete, log a study session, confirm the status says synced, reload in a different browser, sign in and verify identical data. Undo the test record if it was not real study.
7. If you used the local preview for real tracking, export JSON from the preview, sign into the hosted app, and import the backup **after verifying the fresh cloud state**.

Alternative CLI deployment: install the Netlify CLI (`npm install -g netlify-cli`), `netlify login`, `netlify init` (or `netlify link` for an existing site), set runtime variables via the Netlify UI, then `netlify deploy --prod`. Source-controlled deploys are preferred.

## Data safeguards and limitations

- One private owner workspace in MongoDB (one versioned document, suitable for this personal project); all cloud writes use optimistic revision checks. If devices conflict, the application retains the unsynced browser draft and asks you to export/review it before restoring. It does not automatically merge records.
- Local preview and deployed cloud workspace are separate. Local mode is triggered only on localhost/127.0.0.1. Netlify Dev at localhost also uses local preview; test actual syncing on the HTTPS deployment.
- The cloud function validates the snapshot, limits request size to 4 MB, uses signed secure-cookie authentication and checks request origins for writes. It is intended for personal use, not a public multi-user product. Keep a random access password; a full distributed rate limiter or OAuth is a future enhancement. A logged-in browser with stale state cannot overwrite newer state silently; the revision mismatch triggers a conflict.
- Browser refresh restores a timer, but concurrent changes from different devices are handled by revision conflicts rather than live push synchronization. Reload before starting timer on another device. A long unattended timer should be reviewed before logging.
- Database persistence is not a backup guarantee. Export JSON regularly and keep a separate copy. Check scheduled Atlas backup availability for your plan.
- This is the first working version. The advanced wishlist (full recurring-task engine, linked tasks, drag-and-drop planner, independent optional-completion forecast, CAT practice question-by-question tracking, historical forecast snapshots, account management, structured multi-user collections and PWA installability) can be added incrementally. The settings store coaching/wake/sleep times, but this version does not implement a full time-block calendar editor.
- Frontend modules and server function syntax were checked; deterministic core and rendered-view smoke tests pass. A real browser screenshot could not be verified in the build environment because the installed Chromium executable was incomplete. Live MongoDB/Netlify testing requires your own environment variables.

## Project map

```
project-2028/
  public/
    index.html       navigation and app shell
    style.css        responsive black/green theme
    core.js          seed, forecasting, dates, timer math, validation
    app.js           views, editing, local/cloud persistence
  netlify/functions/
    state.mjs        secure single-owner persistence API
  scripts/dev.mjs    zero-dependency local web server
  tests/             core and render smoke tests
  netlify.toml       deploy configuration
  package.json
  .env.example
```

Official references:
- https://docs.netlify.com/build/functions/environment-variables/
- https://docs.netlify.com/build/configure-builds/file-based-configuration/
- https://docs.netlify.com/api-and-cli-guides/cli-guides/get-started-with-cli/
- https://www.mongodb.com/docs/atlas/connect-to-database-deployment/

## Next development session

Open the folder in VS Code. Share the file you want to change or connect the private repo to your coding assistant. Work in a feature branch, run tests, and push only when satisfied. Netlify automatically builds from the connected production branch. Never share your cloud secrets in a prompt.

## Optional TIME schedule

Follow the [dedicated Gmail setup guide](integrations/README.md) to import Dwarka CAT classroom times. Leave the integration unconfigured to retain manual scheduling.
