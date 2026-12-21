# Release preparation

This branch is a draft. No production deployment or database migration has been performed.

## Prepared on this branch

- The learning interface adds leaves and branches only for accepted entries. Quizzes water existing growth.
- The open page refreshes its quiz and applies elapsed-week decay when the week changes.
- The fresh schema and additive `0001_profiles.sql` include the profile table used by the current Worker.
- `0002_profile_revisions.sql` adds a revision column for coordinating saves. Compatible progress can be combined. Conflicting resets or nicknames require a choice.
- `npm run test:functional` covers the interface, quiz, curriculum, synchronization and local SQLite schema checks. Browser and AI behavior are simulated. Synchronization checks use the local Worker with SQLite.
- A real browser was also used with a local Worker, in-memory SQLite and simulated AI. Adding an entry grew one leaf and branch, a five-answer quiz watered the tree without adding growth, and the saved quiz returned after reload.
- Wrangler 4.176.2 ran the Worker and D1 locally. The local smoke check passed for the page, an official example, profile revisions and leaderboard loading. Both additive migrations ran on a separate local D1 database. A fictional existing profile and leaderboard score were preserved in a separate rehearsal.

## Remaining release decisions

1. Independently validate cross-device synchronization in the intended environment. Score verification and the complete candidate implementation remain unfinished.
2. Validate the application in a real browser and against isolated Cloudflare Worker, D1 and AI services. Keep test data separate from production.
3. Check Cloudflare and any other connected services for automatic production deployment from `main`. Disable that trigger or arrange an explicitly approved release process before merging.
4. Review the privacy notice and retention of profile data with the supervising teacher. Keep real student information out of test fixtures.

## Database backup and rehearsal

The candidate's `0003_entry_verifications.sql` sets profile scores to zero and removes the `srv` field from saved JSON. This draft does not include or apply that migration.

1. Before any production change, obtain explicit approval from the database owner and identify the database and its current migration history.
2. Create a dated backup or export. Store it in an approved location and verify that it can be restored into a separate database.
3. Record the existing profile and leaderboard row counts and score totals. Rehearse the proposed migration on the restored copy.
4. Compare counts, scores and saved progress before and after the rehearsal. Stop if any unexpected change appears.
5. Agree on a recovery procedure and who will perform it. Seek explicit approval again for the actual production change.

The additive `0001` creates a missing table and index. It differs from the candidate's `0001` migration and does not upgrade an existing table with a different layout. `0002` adds the revision column once. A database initialized with the fresh schema already has that column. Compare the target database's schema and migration history before deciding which migrations apply. Rehearse the application and database together on the isolated copy. Older app versions cannot save with the revised format.
