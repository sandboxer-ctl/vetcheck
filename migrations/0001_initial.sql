CREATE TABLE IF NOT EXISTS checkins (
  id TEXT PRIMARY KEY,
  pet_name TEXT NOT NULL,
  pet_type TEXT NOT NULL,
  breed TEXT NOT NULL DEFAULT '',
  age_text TEXT NOT NULL DEFAULT '',
  family_first_name TEXT NOT NULL,
  family_last_name TEXT NOT NULL,
  family_phone TEXT NOT NULL DEFAULT '',
  family_email TEXT NOT NULL DEFAULT '',
  mailing_address TEXT NOT NULL DEFAULT '',
  contact_method TEXT NOT NULL CHECK (contact_method IN ('phone','email','in-person')),
  contact_value TEXT NOT NULL DEFAULT '',
  cpr_status TEXT NOT NULL CHECK (cpr_status IN ('yes','no','unsure')),
  cpr_record_json TEXT NOT NULL,
  communication_consent_json TEXT NOT NULL DEFAULT 'null',
  submitted_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'checked-in' CHECK (status IN ('checked-in','in-treatment','discharged'))
);

CREATE INDEX IF NOT EXISTS idx_checkins_submitted_at ON checkins(submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_checkins_status_submitted_at ON checkins(status, submitted_at DESC);

CREATE TABLE IF NOT EXISTS checkin_events (
  id TEXT PRIMARY KEY,
  checkin_id TEXT NOT NULL REFERENCES checkins(id),
  event_type TEXT NOT NULL,
  event_at TEXT NOT NULL,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('client','staff','system')),
  payload_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_checkin_events_checkin_id ON checkin_events(checkin_id, event_at);

CREATE TABLE IF NOT EXISTS intake_rate_limits (
  ip_hash TEXT PRIMARY KEY,
  window_started_at INTEGER NOT NULL,
  request_count INTEGER NOT NULL
);

CREATE TRIGGER IF NOT EXISTS prevent_checkin_event_update
BEFORE UPDATE ON checkin_events
BEGIN
  SELECT RAISE(ABORT, 'check-in audit events are append-only');
END;

CREATE TRIGGER IF NOT EXISTS prevent_checkin_event_delete
BEFORE DELETE ON checkin_events
BEGIN
  SELECT RAISE(ABORT, 'check-in audit events are append-only');
END;
