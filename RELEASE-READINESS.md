# Release preparation

This branch and pull request are drafts. No production deployment or production database migration was performed for this release preparation.

## Release scope

The learning experience includes entry checks, tree growth, weekly watering quizzes, decay, streaks, saved progress and profile synchronization. The leaderboard display and submission routes are retired for this release. Existing score values are preserved. No account is required.

The Worker uses the profile schema's positional SQL parameters in the same order as its values. A profile revision helps coordinate saves across devices. Compatible progress can be combined, while conflicting resets or nicknames require a choice.

## Checks and limits

- `npm run check` runs automated Worker, simulated UI, quiz, curriculum, SQLite schema, synchronization and preview checks. The simulated AI and browser tests do not establish live service behavior.
- `npm run build` checks the Worker and runs a Wrangler dry run locally. No deployment occurs.
- The local Wrangler and D1 smoke test exercises the Worker against a dummy local database. A browser smoke check also covered adding an entry and watering the tree.
- The optional AI-only test uses a real Cloudflare AI binding from a local Worker, without a database. Its result is separate from the simulated tests.
- The previous hosted Cloudflare build was reported as failed. Its detailed log was unavailable during preparation. The local dry run passes, but the next hosted build still needs confirmation.
- Production configuration, live production behavior and production data were not tested or changed.

## Database precautions

The reviewed candidate's `0003_entry_verifications.sql` resets legacy profile scores and removes a field from saved JSON. It is deliberately excluded. Do not apply it to production. The existing migrations and fresh schema remain in the repository, and the Worker does not reset old scores.

Before any production migration, obtain separate explicit approval and identify the target database and its migration history. Make a dated backup or export, store it in an approved location and verify restoration to an isolated database. Record row counts, score totals and representative saved progress. Rehearse any proposed migration on the restored copy and compare those values afterward. Stop on unexpected changes. Agree on a recovery procedure before requesting approval for the production change.

`0001_profiles.sql` creates a missing profile table and index. It does not upgrade an existing table with a different layout. `0002_profile_revisions.sql` adds a revision column once. A database created with the fresh schema already has that column. Check the actual schema and migration history before choosing any migration, and rehearse the application with the restored copy.

## Before release

Confirm the hosted build result and its logs if it fails. Review Cloudflare's production branch and automatic deployment settings before merging anything. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures. Any production deployment or migration needs separate approval.
