# Release preparation

## Current status

- The latest candidate commit is the current head of the linked draft pull request. Consult the pull request's Commits and Checks tabs for its exact SHA and live status.
- GitHub Actions functional checks and Wrangler dry-run build have passed on the current head commit, on both push and pull-request runs.
- Cloudflare Workers Builds reports **Deployed** for the current head commit.
- Cloudflare's pull-request comment gives the current preview URL: https://b08ec05a-living-english-tree-ai.m-yigitkara.workers.dev
- The hosted runtime was not independently exercised by the review tools available for this repository. A successful build is not proof that every route works.
- This is still a draft PR. It has not been merged to `main`. No production database migration or production data change was performed.

## Release scope

The learning experience includes entry checks, tree growth, weekly watering quizzes, decay, streaks, saved progress and profile synchronization. The leaderboard display and submission routes are retired for this release. Existing score values are preserved. No account is required.

The Worker uses the profile schema's positional SQL parameters in the same order as their values. A profile revision helps coordinate saves across devices. Compatible progress can be combined, while conflicting resets or nicknames require a choice.

## Checks and evidence

- GitHub Actions `npm ci`, `npm run check`, and `npm run build` passed on the current pull-request head in both push and pull-request runs.
- Cloudflare Workers Builds reports the current candidate head as deployed to the preview environment.
- The current preview URL listed by Cloudflare is https://b08ec05a-living-english-tree-ai.m-yigitkara.workers.dev
- `npm run check` covers Worker behavior, simulated UI, quiz, curriculum, SQLite schema, synchronization and local preview checks. Simulated AI/browser tests do not establish live service behavior.
- `npm run build` checks the Worker and runs a Wrangler dry run locally. It does not deploy.
- Local Worker/D1 smoke tests use a dummy local database. The optional AI-only test uses a real Cloudflare AI binding from a local Worker, without a database.
- The Wrangler `previews` block declares the `AI` binding. It intentionally does not declare a Preview D1 database because no separate Preview database ID is available.
- No production deployment, migration, or data change has been performed.

## Hosted preview smoke test

Open the [current Cloudflare Preview](https://b08ec05a-living-english-tree-ai.m-yigitkara.workers.dev) and verify:

1. The home page and styles load without a Worker error.
2. Open [the health endpoint](https://b08ec05a-living-english-tree-ai.m-yigitkara.workers.dev/api/health). It should return JSON with `ok: true`, `aiConfigured: true`, `assetsConfigured: true`, `leaderboardConfigured: false`, and `profilesConfigured: false` while Preview D1 remains unconfigured.
3. Enter a known relevant Theme 1 example such as `Republic Day`; it should be accepted. Then try an unrelated entry; the AI should reject it. If AI returns a temporary-unavailable message, inspect Cloudflare runtime logs rather than treating the successful build as proof of AI health.
4. Complete the five-question quiz. Select answers and confirm the next-question flow works; a score of at least four correct should water the tree at most once during the current week.
5. Add an accepted entry and confirm a leaf/branch appears and the entry count updates.
6. Refresh the page and confirm device-local progress is preserved.
7. Confirm that online profile save/load is currently expected to report unavailable in Preview because no Preview D1 binding is configured. Do not test against the production database.

The review environment could read GitHub build metadata but could not directly request the `workers.dev` preview URL, so steps 1-6 remain pending direct browser confirmation. This is a tooling/network limitation, not evidence that the preview itself is broken.

## Preview database limitation

A separate, non-production D1 database is needed to test online profile reads/writes safely in Preview. The production D1 ID must not be reused for Preview. Once a separate Preview database exists, apply the compatible schema to that database, then add its actual ID under `previews.d1_databases`. Confirm that Preview profile reads and writes stay isolated from production. Do not invent a database ID or use the production ID as a shortcut.

This repository change cannot create Cloudflare resources or alter Cloudflare dashboard settings.

## Database precautions

The reviewed candidate's `0003_entry_verifications.sql` resets legacy profile scores and removes a field from saved JSON. It is deliberately excluded. Do not apply it to production. The existing migrations and fresh schema remain in the repository, and the Worker does not reset old scores.

Before any production migration, obtain separate explicit approval and identify the target database and its migration history. Make a dated backup or export, store it in an approved location and verify restoration to an isolated database. Record row counts, score totals and representative saved progress. Rehearse any proposed migration on the restored copy and compare those values afterward. Stop on unexpected changes. Agree on a recovery procedure before requesting approval for the production change.

`0001_profiles.sql` creates a missing profile table and index. It does not upgrade an existing table with a different layout. `0002_profile_revisions.sql` adds a revision column once. A database created with the fresh schema already has that column. Check the actual schema and migration history before choosing any migration, and rehearse the application with the restored copy.

## Before release

1. Complete and record the hosted preview smoke test above.
2. Decide whether online profile synchronization is required for the initial release. If yes, configure and test an isolated Preview D1 database first.
3. Review Cloudflare's production branch and automatic deployment settings before merging anything.
4. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures.
5. Obtain separate approval for any production deployment or database migration.
