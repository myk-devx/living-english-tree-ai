-- Add the profile storage used by this version of the Worker.
-- This migration does not change existing leaderboard or profile rows.
CREATE TABLE IF NOT EXISTS profiles (
  profile_id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL CHECK (length(nickname) BETWEEN 2 AND 20),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 1000),
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS profiles_score_idx ON profiles(score DESC, updated_at ASC);
