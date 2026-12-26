# Release preparation

## Current status

- The learning release has been merged into `main` in commit `94757ee5ecac2a6fa5e26c45cb1b2c019754211e`.
- The merge did not run database migrations or intentionally change stored production data.
- The CI workflow for the merge commit is queued/running; do not assume it passed until GitHub reports its final result.
- Cloudflare's previous successful preview URL was https://b08ec05a-living-english-tree-ai.m-yigitkara.workers.dev. That URL is tied to the candidate preview, not proof that the production deployment after merge is healthy.
- The hosted runtime was not independently exercised from the review environment. A successful build is not proof that every route works.

## Release scope

The learning experience includes entry checks, tree growth, weekly watering quizzes, decay, streaks, saved progress and profile synchronization. The leaderboard display and submission routes are paused for this release. Existing score values are not intentionally reset. No account is required.

The Worker uses the profile schema's positional SQL parameters in the same order as their values. A profile revision helps coordinate saves across devices. Compatible progress can be combined, while conflicting resets or nicknames require a choice.

## Checks and evidence

- The candidate commit `235294203dd14db2b70cd6ccef5084092588a270` passed GitHub Actions functional checks and Wrangler dry-run build for both push and pull-request events. Cloudflare Workers Builds reported success for the candidate preview.
- The merge commit `94757ee5ecac2a6fa5e26c45cb1b2c019754211e` has a new CI run. Check the [main branch Actions runs](https://github.com/myk-devx/living-english-tree-ai/actions) for the final result.
- `npm run check` covers Worker behavior, simulated UI, quiz, curriculum, SQLite schema, synchronization and local preview checks. Simulated AI/browser tests do not establish live service behavior.
- `npm run build` checks the Worker and runs a Wrangler dry run locally. It does not deploy.
- Local Worker/D1 smoke tests use a dummy local database. The optional AI-only test uses a real Cloudflare AI binding from a local Worker, without a database.
- The Wrangler `previews` block declares the `AI` binding. It intentionally does not declare a Preview D1 database because no separate Preview database ID is available.
- No production database migration was performed as part of the merge.

## Post-merge smoke test

Open the actual production URL configured in Cloudflare, not only the candidate preview, and verify:

1. The home page and static assets load without a Worker error.
2. `/api/health` returns the expected health/configuration fields.
3. A relevant Theme 1 example such as `Republic Day` is accepted. An unrelated entry should be rejected. If AI returns a temporary-unavailable response, inspect Cloudflare runtime logs.
4. The five-question quiz loads, answers can be selected, and watering behaves as intended.
5. An accepted entry adds a leaf/branch and updates the entry count.
6. Refreshing preserves device-local progress.
7. Online profile saving/loading is tested only after verifying that the production D1 schema contains the required `profiles` table and `revision` column. Do not run migrations just to clear an error.

The review environment could read GitHub build metadata but could not directly request the `workers.dev` preview URL, so runtime behavior is not independently confirmed.

## Preview database limitation

A separate, non-production D1 database is needed to test online profile reads/writes safely in Preview. The production D1 ID must not be reused for Preview. Once a separate Preview database exists, apply the compatible schema to that database, then add its actual ID under `previews.d1_databases`. Confirm that Preview profile reads and writes stay isolated from production.

This repository change cannot create Cloudflare resources or alter Cloudflare dashboard settings.

## Database precautions

The excluded candidate migration `0003_entry_verifications.sql` resets legacy profile scores and removes a field from saved JSON. Do not apply it to production.

The migrations `0001_profiles.sql` and `0002_profile_revisions.sql` are intended for compatible starting schemas. `0001_profiles.sql` creates a missing profile table; it does not upgrade an existing table with a different layout. `0002_profile_revisions.sql` adds a revision column once. A database created with the fresh schema already has that column. Check the actual production schema and migration history before choosing any migration.

Before any production migration, obtain separate explicit approval and identify the target database and its migration history. Make a dated backup or export, store it in an approved location and verify restoration to an isolated database. Record row counts, score totals and representative saved progress. Rehearse any proposed migration on the restored copy and compare those values afterward. Stop on unexpected changes. Agree on a recovery procedure before requesting approval for the production change.

## Remaining release checks

1. Confirm CI is green for the merge commit.
2. Confirm Cloudflare's post-merge deployment status and open the actual production URL.
3. Complete the production smoke test above.
4. Verify the production profile schema before relying on online profile synchronization.
5. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures.
