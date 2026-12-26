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
- A GitHub Actions workflow now runs `npm ci`, `npm run check` and `npm run build` on pushes and pull requests. A green workflow is required evidence before merge; this commit does not itself prove the workflow has passed.
- The hosted Cloudflare build was reported as failing at `npx wrangler preview` because the Wrangler configuration has no `previews` block. This is distinct from the local dry-run build. The current production D1 binding must not be copied into preview configuration automatically.
- Production configuration, live production behavior and production data were not tested or changed.

## Hosted Cloudflare preview blocker

The reported hosted error requests preview bindings for `DB` and `AI`. To resolve it safely, first create or identify a **separate, non-production Cloudflare D1 database** for preview and confirm that the preview environment is permitted to use Workers AI. Then configure the Wrangler `previews` block using the actual preview database ID and AI binding required by the current Cloudflare build setup. Do not use the production database ID, guess an ID, or put a placeholder into a deployable configuration. Verify that preview profile reads and writes are isolated before using it.

If a preview deployment is not needed, review the Cloudflare Workers Builds configuration and choose the intended build/deploy flow instead of running `wrangler preview` as an ordinary production deploy command. Do not change the command to a production deploy until the target branch, bindings, migrations, and automatic deployment behavior have been reviewed. This repository commit cannot create Cloudflare resources or change dashboard settings.

## Database precautions

The reviewed candidate's `0003_entry_verifications.sql` resets legacy profile scores and removes a field from saved JSON. It is deliberately excluded. Do not apply it to production. The existing migrations and fresh schema remain in the repository, and the Worker does not reset old scores.

Before any production migration, obtain separate explicit approval and identify the target database and its migration history. Make a dated backup or export, store it in an approved location and verify restoration to an isolated database. Record row counts, score totals and representative saved progress. Rehearse any proposed migration on the restored copy and compare those values afterward. Stop on unexpected changes. Agree on a recovery procedure before requesting approval for the production change.

`0001_profiles.sql` creates a missing profile table and index. It does not upgrade an existing table with a different layout. `0002_profile_revisions.sql` adds a revision column once. A database created with the fresh schema already has that column. Check the actual schema and migration history before choosing any migration, and rehearse the application with the restored copy.

## Before release

Confirm the GitHub Actions checks and hosted Preview result. Verify the preview URL loads, static assets and AI entry checks work, and document that profile cloud sync is unavailable until a separate Preview D1 database is configured. Review Cloudflare's production branch and automatic deployment settings before merging anything. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures. Any production deployment or migration needs separate approval.
