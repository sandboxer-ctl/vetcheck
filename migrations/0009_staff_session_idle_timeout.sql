ALTER TABLE staff_sessions ADD COLUMN last_activity_at INTEGER NOT NULL DEFAULT 0;
UPDATE staff_sessions SET last_activity_at=created_at WHERE last_activity_at=0;
CREATE INDEX IF NOT EXISTS idx_staff_sessions_last_activity ON staff_sessions(last_activity_at);
