# Release readiness

## Current status

- The learning release is merged into `main`.
- Latest reviewed commit: `8dfebedfb25051c488838ef97dc85265dfc6969b` (health-check schema detection plus regression tests).
- GitHub Actions CI completed successfully for that commit: dependency installation, the full functional test suite, and Wrangler dry-run build all passed.
- Cloudflare Workers Builds reported success for the same commit. Reported version ID: `cb4faeea-564c-4789-b8f7-0887688d2026`.
- No database migration or intentional production data change was performed.
- The review environment cannot resolve/reach the hosted `workers.dev` URL, so the live page and live `/api/health` endpoint could not be independently exercised. A successful build does not prove all runtime paths work.
- The candidate preview URL previously reported by Cloudflare was https://b08ec05a-living-english-tree-ai.m-yigitkara.workers.dev. Confirm the correct current production URL in Cloudflare before testing; do not assume a preview URL is the production URL.

## Release scope

The learning experience includes entry checks, tree growth, weekly watering quizzes, decay, streaks, saved progress and optional profile synchronization. The leaderboard display and submission routes are paused for this release. Existing score values are not intentionally reset. No account is required.

The Worker checks the `profiles.revision` column before reporting profile synchronization as configured. This is a read-only schema check; it does not create tables or change data. A profile revision helps coordinate saves across devices. Compatible progress can be combined, while conflicting resets or nicknames require a choice.

## Verification completed

- GitHub Actions CI passed for commit `8dfebedfb25051c488838ef97dc85265dfc6969b`: `npm ci`, `npm run check`, and `npm run build`.
- Cloudflare Workers Builds reported success for the same commit.
- `npm run check` covers Worker behavior, mocked AI acceptance/rejection, input validation, quiz order/restore/watering, learning days, save status, curriculum relevance, entry handling, SQLite profile schema, synchronization, UI syntax/runtime smoke tests, and local preview checks.
- The Worker tests verify that the health endpoint reports profile synchronization unavailable when the database binding is missing or the profile revision schema is absent.
- `npm run build` performs a Wrangler dry run. It does not by itself prove that a hosted Worker responds correctly.
- Simulated AI/browser tests do not establish live AI behavior or real-browser compatibility.
- The Wrangler `previews` block declares the `AI` binding. It intentionally does not declare a Preview D1 database because no separate Preview database ID is available.
- No production database migration was performed.

## User's final browser smoke test

Open the current production URL shown in Cloudflare, not only an old candidate-preview URL. Check the following:

1. The home page loads, styles render, and no Worker error is shown.
2. Open `/api/health`. It should return JSON with `ok: true`, `aiConfigured: true`, `assetsConfigured: true`, and `leaderboardConfigured: false`. `profilesConfigured` should be true only if the required profile table and revision column exist in the bound database.
3. Submit a relevant Theme 1 example such as `Republic Day`. It should be accepted. Submit an unrelated phrase and confirm the app rejects it or asks for a clearer theme connection. If AI reports temporary unavailability, check Cloudflare runtime logs.
4. Complete a five-question quiz. Verify answer selection, question progression, results, and the weekly watering behavior.
5. Submit a relevant entry and confirm the tree grows and the entry count updates.
6. Refresh the page and confirm local progress remains.
7. If the UI offers online profile save/load, test it only after confirming the production database schema is compatible. Do not run a migration just to clear an error.
8. Check the browser console for uncaught JavaScript errors and check the Worker logs if an API request fails.

For a clean local-progress test, first note the current test profile or use a fresh browser profile. Do not clear the user's existing browser storage if it contains progress they want to keep.

## Preview database limitation

A separate, non-production D1 database is needed to test online profile reads/writes safely in Preview. The production D1 ID must not be reused for Preview. Once a separate Preview database exists, apply the compatible schema to that database, then add its actual ID under `previews.d1_databases`. Confirm that Preview profile reads and writes stay isolated from production.

This repository change cannot create Cloudflare resources or alter Cloudflare dashboard settings.

## Database precautions

The excluded candidate migration `0003_entry_verifications.sql` resets legacy profile scores and removes a field from saved JSON. Do not apply it to production.

The migrations `0001_profiles.sql` and `0002_profile_revisions.sql` are intended for compatible starting schemas. `0001_profiles.sql` creates a missing profile table; it does not upgrade an existing table with a different layout. `0002_profile_revisions.sql` adds a revision column once. A database created with the fresh schema already has that column. Check the actual production schema and migration history before choosing any migration.

Before any production migration, obtain separate explicit approval and identify the target database and its migration history. Make a dated backup or export, store it in an approved location and verify restoration to an isolated database. Record row counts, score totals and representative saved progress. Rehearse any proposed migration on the restored copy and compare those values afterward. Stop on unexpected changes. Agree on a recovery procedure before requesting approval for the production change.

## Remaining items

1. User verifies the hosted app in a browser using the checklist above.
2. Confirm the current production URL and observe the live runtime response.
3. If online profile sync is desired, verify the production profile schema before relying on it; use an isolated Preview database for testing future changes.
4. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures.
