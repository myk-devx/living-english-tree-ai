-- Run after 0001_profiles.sql on databases using the earlier profile schema.
-- Existing progress is retained and begins at revision zero.
ALTER TABLE profiles ADD COLUMN revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0);
