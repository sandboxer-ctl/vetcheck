CREATE TABLE IF NOT EXISTS clinical_cases (
  id TEXT PRIMARY KEY,
  checkin_id TEXT NOT NULL UNIQUE REFERENCES checkins(id),
  triage_level TEXT NOT NULL DEFAULT 'not-assigned' CHECK (triage_level IN ('not-assigned','immediate','emergent','urgent','standard','non-urgent')),
  patient_status TEXT NOT NULL DEFAULT 'checked-in' CHECK (patient_status IN ('checked-in','triage','exam','in-treatment','monitoring','ready-for-discharge','discharged')),
  location TEXT NOT NULL DEFAULT '',
  presenting_concern TEXT NOT NULL DEFAULT '',
  weight_value TEXT NOT NULL DEFAULT '',
  weight_unit TEXT NOT NULL DEFAULT 'kg',
  allergies TEXT NOT NULL DEFAULT '',
  current_medications TEXT NOT NULL DEFAULT '',
  medical_history TEXT NOT NULL DEFAULT '',
  assessment TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT '',
  assigned_dvm TEXT NOT NULL DEFAULT '',
  primary_caretaker TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_clinical_cases_status_updated ON clinical_cases(patient_status, updated_at DESC);

CREATE TABLE IF NOT EXISTS clinical_observations (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id),
  kind TEXT NOT NULL CHECK (kind IN ('vital','exam','note','diagnostic-result','handoff')),
  label TEXT NOT NULL,
  value TEXT NOT NULL DEFAULT '',
  unit TEXT NOT NULL DEFAULT '',
  notes TEXT NOT NULL DEFAULT '',
  recorded_at TEXT NOT NULL,
  recorded_by TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS idx_clinical_observations_case_time ON clinical_observations(case_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS treatment_orders (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id),
  category TEXT NOT NULL CHECK (category IN ('medication','fluid','procedure','diagnostic','nursing','monitoring')),
  name TEXT NOT NULL,
  instructions TEXT NOT NULL DEFAULT '',
  dose TEXT NOT NULL DEFAULT '',
  route TEXT NOT NULL DEFAULT '',
  frequency TEXT NOT NULL DEFAULT '',
  scheduled_for TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ordered' CHECK (status IN ('ordered','due','in-progress','completed','held','cancelled')),
  due_at TEXT NOT NULL DEFAULT '',
  completed_at TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_treatment_orders_case_status_due ON treatment_orders(case_id, status, due_at);

CREATE TABLE IF NOT EXISTS clinical_events (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES clinical_cases(id),
  event_type TEXT NOT NULL,
  event_at TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT '',
  payload_json TEXT NOT NULL DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_clinical_events_case_time ON clinical_events(case_id, event_at DESC);

CREATE TRIGGER IF NOT EXISTS prevent_clinical_event_update
BEFORE UPDATE ON clinical_events
BEGIN
  SELECT RAISE(ABORT, 'clinical audit events are append-only');
END;

CREATE TRIGGER IF NOT EXISTS prevent_clinical_event_delete
BEFORE DELETE ON clinical_events
BEGIN
  SELECT RAISE(ABORT, 'clinical audit events are append-only');
END;
