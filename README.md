# Project 2028

A personal, dark green and black CAT 2027 + UPSC CSE 2028 preparation workspace.

## Start on your Mac

Use Node 20.19 or newer.

```bash
cd project-2028
npm ci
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
- **UPSC forecast:** projected GS completion dates update after changes. Once at least 14 days and 7 planned lectures exist in history, a pace estimate compares actual dated lecture completions with the schedule over up to the previous 28 days. Phase edits change that comparison; it is not an immutable history of old plans.
- **Timers:** the Overview timer can start any category; the UPSC/CAT page timers can start only their own categories. One shared, persisted session prevents double-counting; finish a different exam's running session from Overview before starting a new one. Start a single session on this device, pause, resume and finish to log seconds. Start/stop timestamps persist on refresh. A study session crossing midnight is apportioned to Indian calendar dates. Do not duplicate a timed session manually. Manual entries have duration/date, not exact intervals, so overlapping manual entries cannot be detected automatically.
- **Calendar:** day detail, monthly total time, annual heatmap and streak. Streak threshold is editable.
- **Data:** JSON export and validated restoration; CSV for study sessions. Backups replace the workspace, not merge it.

## Vercel deployment

Import the private repository into Vercel. Use Node 22, npm run build and public as the output directory per vercel.json. The server entry is api/state.ts. The build also produces compatibility bundles for local tests.

Configure MONGODB_URI for a dedicated MongoDB Atlas database with read/write access and allow the deployment's outbound addresses. Set APP_PASSWORD to a long random password and SESSION_SECRET to a separate random value of at least 32 characters. Keep secrets out of source control. Redeploy and sign in over HTTPS. Login allows eight attempts per client per fixed ten-minute window.

## Daily workflow

Select Switch to coursework on Today to replace exam targets with your assignments. Add courses under Courses, then choose a course when creating deadlines. Focus starts the shared timer. Switch back to exams at any time. On mobile, More opens exam pages, analytics, logs and settings. Calendar dots mark unfinished tasks. TIME imports appear in CAT and Routine.


Overview prioritizes dated tasks, due reviews and assigned lectures. Missed lectures fill spare slots within each discipline. Weekly pace compares logged time against planned study blocks or the daily goal, Monday through Sunday in India. Behind means prior days' targets remain unmet. Ahead means today's cumulative target is exceeded.

Use Today or Calendar for repeating tasks and Routine for time blocks. Split overnight sleep at midnight. Calendar shows planned blocks by day. UPSC tracks notes and PYQs independently and schedules in-app reviews 1, 7 and 30 days after completion. Add Sociology lectures for its separate forecast. In CAT, add topic breakdowns under each result. Accuracy below 60% flags a weakness and 80% or more a strength.

## Galaxy S25

Open the HTTPS site in Chrome and choose Add to Home screen and Install. Sign in while connected. An open authenticated tab can reload offline. The tab stores a workspace snapshot and unsynced edits use browser local storage. Reconnect before closing. Independent edits merge automatically. Export conflicting drafts before resolving them in Settings. Use only on a trusted device.

Run npm run check and node tests/mobile.mjs for checks. Set CHROME to your Chrome executable outside macOS.

## Optional TIME schedule

Follow the [dedicated Gmail setup guide](integrations/README.md) to import Dwarka CAT classroom times. Leave the integration unconfigured to retain manual scheduling.
