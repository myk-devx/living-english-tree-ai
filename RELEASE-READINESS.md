# Release preparation

This branch is a draft. No production deployment or database migration has been performed.

## Prepared locally

- The learning interface adds leaves and branches only for accepted entries. Quizzes water existing growth.
- The open page refreshes its quiz and applies elapsed-week decay when the week changes.
- The fresh schema and additive `0001_profiles.sql` include the profile table used by the current Worker.
- `npm run test:functional` covers the interface, quiz, curriculum and local SQLite schema checks. Browser, profile-service and AI behavior in these checks are simulated.

## Remaining release decisions

1. Complete and independently validate cross-device synchronization and score verification. The current draft does not contain the complete candidate implementation.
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

The additive migration in this branch creates a missing table and index. It differs from the candidate's `0001` migration and does not upgrade an existing table with a different layout. Compare the target database's schema and migration history before deciding whether it applies.
