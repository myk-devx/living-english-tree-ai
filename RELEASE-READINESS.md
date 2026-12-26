# Release preparation

The release candidate has passed GitHub Actions functional checks and a Wrangler dry-run build. Cloudflare Workers Builds also reports a successful preview deployment for commit `752d092bb09abb2fb128beaab019de9546c5281c`. The actual hosted preview could not be independently exercised from this review environment, so treat runtime behavior as pending until the preview URL is opened and tested.

No production deployment or production database migration was performed.

## Release scope

The learning experience includes entry checks, tree growth, weekly watering quizzes, decay, streaks, saved progress and profile synchronization. The leaderboard display and submission routes are retired for this release. Existing score values are preserved. No account is required.

The Worker uses the profile schema's positional SQL parameters in the same order as its values. A profile revision helps coordinate saves across devices. Compatible progress can be combined, while conflicting resets or nicknames require a choice.

## Checks and evidence

- GitHub Actions `npm ci`, `npm run check`, and `npm run build` all passed for the release candidate commit `752d092bb09abb2fb128beaab019de9546c5281c`, on both push and pull-request runs.
- Cloudflare Workers Builds reports a successful preview deployment for that commit. The bot also reported “Preview URL unavailable” in its deployment metadata, despite listing a preview URL; runtime access and behavior still need a manual check.
- `npm run check` covers Worker, simulated UI, quiz, curriculum, SQLite schema, synchronization and preview checks. Simulated AI/browser tests do not establish live service behavior.
- `npm run build` checks the Worker and runs a Wrangler dry run locally. It does not deploy.
- Local Worker/D1 smoke tests use a dummy local database. The optional AI-only test uses a real Cloudflare AI binding from a local Worker, without a database.
- The Wrangler `previews` block now declares the `AI` binding. It intentionally does not declare a Preview D1 database because no separate Preview database ID is available.
- Production configuration, live production behavior and production data have not been tested or changed.

## Hosted Preview and remaining limitations

The previous hosted build failed because Wrangler configuration had no `previews` block. The candidate now includes one with an `AI` binding, and Cloudflare reports the subsequent preview deployment as successful.

A separate, non-production D1 database is still needed to test online profile reads/writes safely in Preview. The production D1 ID must not be reused for Preview. After creating a separate Preview database, apply the compatible schema to that database, then add its actual ID under `previews.d1_databases`. Confirm that Preview profile reads and writes stay isolated from production.

Open the Cloudflare preview URL from the pull request's Cloudflare deployment comment and check:
1. The page and static assets load.
2. A relevant entry is accepted and an unrelated entry is rejected.
3. The quiz loads, answers are selectable, and watering behaves as intended.
4. Progress persists after refresh on the same device.
5. Online profile save/load is expected to be unavailable until Preview D1 is configured. Do not treat this as a production-ready synchronization test.

If the preview URL is unavailable, use the Cloudflare build details link from the pull request's check run to inspect its deployment status and logs. This repository change cannot change Cloudflare dashboard settings or create Cloudflare resources.

## Database precautions

The reviewed candidate's `0003_entry_verifications.sql` resets legacy profile scores and removes a field from saved JSON. It is deliberately excluded. Do not apply it to production. The existing migrations and fresh schema remain in the repository, and the Worker does not reset old scores.

Before any production migration, obtain separate explicit approval and identify the target database and its migration history. Make a dated backup or export, store it in an approved location and verify restoration to an isolated database. Record row counts, score totals and representative saved progress. Rehearse any proposed migration on the restored copy and compare those values afterward. Stop on unexpected changes. Agree on a recovery procedure before requesting approval for the production change.

`0001_profiles.sql` creates a missing profile table and index. It does not upgrade an existing table with a different layout. `0002_profile_revisions.sql` adds a revision column once. A database created with the fresh schema already has that column. Check the actual schema and migration history before choosing any migration, and rehearse the application with the restored copy.

## Before release

Confirm the hosted Preview can be opened and tested. Review Cloudflare's production branch and automatic deployment settings before merging anything. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures. Any production deployment or migration needs separate approval.
