ALTER TABLE checkins ADD COLUMN vaccines_status TEXT NOT NULL DEFAULT '';
ALTER TABLE checkins ADD COLUMN monthly_preventives TEXT NOT NULL DEFAULT '';
ALTER TABLE checkins ADD COLUMN medical_conditions TEXT NOT NULL DEFAULT '';
ALTER TABLE checkins ADD COLUMN current_medications TEXT NOT NULL DEFAULT '';
