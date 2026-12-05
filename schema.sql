CREATE TABLE IF NOT EXISTS leaderboard (
  nickname TEXT PRIMARY KEY COLLATE NOCASE,
  score INTEGER NOT NULL CHECK (score >= 1 AND score <= 1000),
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS leaderboard_score_idx ON leaderboard(score DESC, updated_at ASC);
