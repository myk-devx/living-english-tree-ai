CREATE TABLE IF NOT EXISTS leaderboard (
  nickname TEXT PRIMARY KEY COLLATE NOCASE,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 1000),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS leaderboard_score_idx ON leaderboard(score DESC, updated_at ASC);

CREATE TABLE IF NOT EXISTS profiles (
  profile_id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL CHECK (length(nickname) BETWEEN 2 AND 20),
  score INTEGER NOT NULL DEFAULT 0 CHECK (score >= 0 AND score <= 1000),
  state_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0)
);
CREATE INDEX IF NOT EXISTS profiles_score_idx ON profiles(score DESC, updated_at ASC);
