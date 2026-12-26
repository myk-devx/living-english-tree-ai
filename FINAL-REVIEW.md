# Reviewed candidate integration

The reviewed archive was compared with the existing release branch. Its useful profile synchronization changes and updated Worker tests were integrated while preserving the existing project layout. Profile queries use positional parameters in the correct order. Tests were adjusted to reflect the actual Worker response behavior and the paused leaderboard.

The leaderboard is paused for the initial release. The page no longer displays rankings and the Worker no longer handles leaderboard submissions. Existing score values remain in the database and profile saves do not overwrite them. The learning features, including quiz restoration, watering, decay, streaks and progress synchronization, remain available.

The candidate's `0003_entry_verifications.sql` is excluded because it resets legacy scores and removes a saved JSON field. See `RELEASE-READINESS.md` for backup, rehearsal and approval requirements. No production migration or deployment was performed.

See the draft pull request for the results of local, simulated and live AI checks and for outstanding hosted build limitations.
