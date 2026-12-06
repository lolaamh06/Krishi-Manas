-- Initial schema. Timestamps are ISO 8601 UTC strings. Booleans are 0 or 1.

CREATE TABLE users (
  id INTEGER PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('farmer', 'mitra', 'admin')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending', 'rejected', 'disabled')),
  name TEXT NOT NULL,
  preferred_lang TEXT NOT NULL DEFAULT 'en' CHECK (preferred_lang IN ('en', 'hi')),
  created_at TEXT NOT NULL
);

CREATE TABLE credentials (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('phone', 'email')),
  identifier TEXT NOT NULL UNIQUE,
  secret_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 0,
  failed_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TEXT
);

CREATE TABLE login_attempts (
  id INTEGER PRIMARY KEY,
  identifier TEXT NOT NULL,
  at TEXT NOT NULL,
  ok INTEGER NOT NULL
);
CREATE INDEX login_attempts_identifier_at ON login_attempts (identifier, at);

CREATE TABLE taluks (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  lat REAL,
  lng REAL,
  approximate INTEGER NOT NULL DEFAULT 1,
  centroid_source TEXT,
  weather TEXT NOT NULL DEFAULT 'none' CHECK (weather IN ('none', 'flood', 'drought'))
);

CREATE TABLE taluk_adjacency (
  taluk_id INTEGER NOT NULL REFERENCES taluks(id),
  neighbour_id INTEGER NOT NULL REFERENCES taluks(id),
  PRIMARY KEY (taluk_id, neighbour_id)
);

CREATE TABLE farmers (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  phone TEXT NOT NULL UNIQUE,
  taluk_id INTEGER NOT NULL REFERENCES taluks(id),
  village TEXT NOT NULL,
  land_acres REAL NOT NULL,
  lat REAL,
  lng REAL,
  onboarding_complete INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX farmers_taluk ON farmers (taluk_id);

CREATE TABLE consents (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('data_use', 'mitra_contact')),
  granted_at TEXT NOT NULL
);

CREATE TABLE mitras (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  taluk_id INTEGER NOT NULL REFERENCES taluks(id),
  phone TEXT,
  approval TEXT NOT NULL DEFAULT 'pending' CHECK (approval IN ('pending', 'approved', 'rejected')),
  on_duty INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  capacity INTEGER NOT NULL DEFAULT 25
);

CREATE TABLE assignments (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  mitra_id INTEGER NOT NULL REFERENCES mitras(user_id),
  out_of_taluk INTEGER NOT NULL DEFAULT 0,
  reason TEXT NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT
);
CREATE UNIQUE INDEX assignments_one_current ON assignments (farmer_id) WHERE ended_at IS NULL;
CREATE INDEX assignments_mitra ON assignments (mitra_id) WHERE ended_at IS NULL;

CREATE TABLE checkins (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  created_at TEXT NOT NULL
);
CREATE INDEX checkins_farmer ON checkins (farmer_id, created_at);

-- The only place wellbeing and safety answers live. Never copy these rows into logs, audit entries or responses
-- meant for the farmer.
CREATE TABLE checkin_answers (
  checkin_id INTEGER NOT NULL REFERENCES checkins(id) ON DELETE CASCADE,
  question_id TEXT NOT NULL,
  answer TEXT,
  skipped INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (checkin_id, question_id)
);

CREATE TABLE scores (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  checkin_id INTEGER REFERENCES checkins(id),
  source TEXT NOT NULL CHECK (source IN ('checkin', 'recompute')),
  created_at TEXT NOT NULL,
  loan TEXT NOT NULL,
  harvest TEXT NOT NULL,
  land_acres REAL NOT NULL,
  market TEXT NOT NULL,
  weather TEXT NOT NULL,
  pillar_f REAL NOT NULL,
  pillar_p REAL NOT NULL,
  pillar_m REAL NOT NULL,
  pillar_w REAL NOT NULL,
  raw INTEGER NOT NULL,
  final INTEGER NOT NULL,
  zone TEXT NOT NULL CHECK (zone IN ('safe', 'watch', 'urgent')),
  forced_by_safety INTEGER NOT NULL DEFAULT 0,
  reasons_json TEXT NOT NULL,
  partial INTEGER NOT NULL DEFAULT 0,
  trend TEXT,
  baseline_final INTEGER,
  config_json TEXT NOT NULL
);
CREATE INDEX scores_farmer ON scores (farmer_id, id);

CREATE TABLE mitra_verifications (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  mitra_id INTEGER NOT NULL REFERENCES mitras(user_id),
  field TEXT NOT NULL CHECK (field IN ('loanOverdue', 'harvest', 'landAcres', 'market')),
  value TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX verifications_farmer ON mitra_verifications (farmer_id, field, id);

CREATE TABLE discrepancies (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  field TEXT NOT NULL,
  farmer_value TEXT NOT NULL,
  verified_value TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('verification', 'checkin')),
  created_at TEXT NOT NULL
);
CREATE INDEX discrepancies_farmer ON discrepancies (farmer_id, id);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_by INTEGER REFERENCES users(id),
  updated_at TEXT NOT NULL
);

CREATE TABLE audit_log (
  id INTEGER PRIMARY KEY,
  actor_id INTEGER REFERENCES users(id),
  action TEXT NOT NULL,
  entity TEXT NOT NULL,
  entity_id INTEGER,
  meta_json TEXT,
  at TEXT NOT NULL
);

CREATE TABLE cases (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  mitra_id INTEGER REFERENCES mitras(user_id),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'contacted', 'visited', 'resolved')),
  priority TEXT NOT NULL CHECK (priority IN ('normal', 'high', 'critical')),
  trigger TEXT NOT NULL CHECK (trigger IN ('urgent', 'sos', 'safety')),
  opened_at TEXT NOT NULL,
  acknowledged_at TEXT,
  contacted_at TEXT,
  visited_at TEXT,
  resolved_at TEXT,
  closed_by_admin INTEGER NOT NULL DEFAULT 0,
  ack_deadline TEXT,
  escalated_at TEXT,
  reminders_sent INTEGER NOT NULL DEFAULT 0,
  needs_reack INTEGER NOT NULL DEFAULT 0,
  stalled_at TEXT,
  no_mitra INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX cases_one_open ON cases (farmer_id) WHERE status <> 'resolved';
CREATE INDEX cases_status ON cases (status, priority);

CREATE TABLE case_events (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES cases(id),
  actor_id INTEGER REFERENCES users(id),
  kind TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  note TEXT,
  at TEXT NOT NULL
);
CREATE INDEX case_events_case ON case_events (case_id, id);

CREATE TABLE messages (
  id INTEGER PRIMARY KEY,
  case_id INTEGER NOT NULL REFERENCES cases(id),
  sender_id INTEGER NOT NULL REFERENCES users(id),
  sender_role TEXT NOT NULL,
  body TEXT NOT NULL,
  visible_to_farmer INTEGER NOT NULL DEFAULT 1,
  at TEXT NOT NULL
);
CREATE INDEX messages_case ON messages (case_id, id);

CREATE TABLE notifications (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  case_id INTEGER REFERENCES cases(id),
  created_at TEXT NOT NULL,
  read_at TEXT
);
CREATE INDEX notifications_user ON notifications (user_id, id);

CREATE TABLE sms_outbox (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_phone TEXT,
  body TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'stub'
);

CREATE TABLE reassignment_requests (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  reason TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  decided_by INTEGER REFERENCES users(id),
  decided_at TEXT,
  decision_note TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE schemes (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_hi TEXT NOT NULL,
  rules_json TEXT NOT NULL,
  sample INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE farmer_schemes (
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  scheme_id INTEGER NOT NULL REFERENCES schemes(id),
  state TEXT NOT NULL CHECK (state IN ('interested', 'applied')),
  updated_at TEXT NOT NULL,
  PRIMARY KEY (farmer_id, scheme_id)
);

CREATE TABLE documents (
  id INTEGER PRIMARY KEY,
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  type TEXT NOT NULL,
  original_name TEXT NOT NULL,
  stored_name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE mitra_tasks (
  id INTEGER PRIMARY KEY,
  mitra_id INTEGER NOT NULL REFERENCES mitras(user_id),
  farmer_id INTEGER REFERENCES farmers(user_id),
  title TEXT NOT NULL,
  due_at TEXT,
  done_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE checklist_items (
  id INTEGER PRIMARY KEY,
  label TEXT NOT NULL,
  sort INTEGER NOT NULL
);
INSERT INTO checklist_items (label, sort) VALUES
  ('Confirmed the loan situation with the farmer', 1),
  ('Checked the harvest outcome on site', 2),
  ('Confirmed land size', 3),
  ('Asked about market access', 4),
  ('Shared the helpline number', 5),
  ('Agreed the next contact date', 6);

CREATE TABLE visits (
  id INTEGER PRIMARY KEY,
  mitra_id INTEGER NOT NULL REFERENCES mitras(user_id),
  farmer_id INTEGER NOT NULL REFERENCES farmers(user_id),
  case_id INTEGER REFERENCES cases(id),
  visited_at TEXT NOT NULL,
  outcome TEXT NOT NULL,
  notes TEXT NOT NULL,
  checklist_json TEXT NOT NULL
);

CREATE TABLE broadcasts (
  id INTEGER PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES users(id),
  audience TEXT NOT NULL CHECK (audience IN ('all', 'taluk')),
  taluk_id INTEGER REFERENCES taluks(id),
  message TEXT NOT NULL,
  recipients INTEGER NOT NULL,
  created_at TEXT NOT NULL
);
