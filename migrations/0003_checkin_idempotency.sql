ALTER TABLE checkins ADD COLUMN submission_key TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_checkins_submission_key ON checkins(submission_key);
