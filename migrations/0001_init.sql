-- MathPal schema for Cloudflare D1 (SQLite).
-- All timestamps are ISO-8601 UTC strings and all JSON columns are TEXT.

PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('parent', 'teacher')),
  display_name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE TABLE auth_sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX auth_sessions_user_idx ON auth_sessions (user_id);

CREATE TABLE students (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar TEXT NOT NULL DEFAULT 'fox',
  grade INTEGER NOT NULL CHECK (grade BETWEEN 1 AND 6),
  birth_year INTEGER,
  pin_hash TEXT NOT NULL,
  settings TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX students_parent_idx ON students (parent_id);

CREATE TABLE strands (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE skills (
  id TEXT PRIMARY KEY,
  strand_id TEXT NOT NULL REFERENCES strands (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  grade_level INTEGER NOT NULL CHECK (grade_level BETWEEN 1 AND 6),
  input_type TEXT NOT NULL,
  generator_key TEXT NOT NULL,
  expected_time_sec INTEGER NOT NULL DEFAULT 30,
  sort_order INTEGER NOT NULL
);

CREATE INDEX skills_strand_idx ON skills (strand_id);

CREATE TABLE skill_prerequisites (
  skill_id TEXT NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
  requires_skill_id TEXT NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
  PRIMARY KEY (skill_id, requires_skill_id)
);

CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('practice', 'placement', 'review')),
  started_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ended_at TEXT,
  score INTEGER
);

CREATE INDEX sessions_student_started_idx ON sessions (student_id, started_at);

CREATE TABLE questions (
  id TEXT PRIMARY KEY,
  skill_id TEXT NOT NULL REFERENCES skills (id),
  session_id TEXT REFERENCES sessions (id) ON DELETE CASCADE,
  input_type TEXT NOT NULL,
  prompt_json TEXT NOT NULL,
  correct_answer TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX questions_session_idx ON questions (session_id);

CREATE TABLE attempts (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  question_id TEXT NOT NULL REFERENCES questions (id) ON DELETE CASCADE,
  session_id TEXT REFERENCES sessions (id) ON DELETE CASCADE,
  submitted_answer TEXT NOT NULL,
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
  step_errors TEXT NOT NULL DEFAULT '[]',
  time_ms INTEGER NOT NULL DEFAULT 0,
  hints_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX attempts_student_created_idx ON attempts (student_id, created_at);
CREATE INDEX attempts_session_idx ON attempts (session_id);

CREATE TABLE skill_mastery (
  student_id TEXT NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
  mastery_score REAL NOT NULL DEFAULT 0,
  attempts_count INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  last_practiced_at TEXT,
  next_review_at TEXT,
  PRIMARY KEY (student_id, skill_id)
);

CREATE INDEX skill_mastery_student_review_idx ON skill_mastery (student_id, next_review_at);

CREATE TABLE error_patterns (
  student_id TEXT NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  skill_id TEXT NOT NULL REFERENCES skills (id) ON DELETE CASCADE,
  error_key TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  last_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (student_id, skill_id, error_key)
);

CREATE TABLE ai_reports (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  session_id TEXT REFERENCES sessions (id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN ('session', 'weekly')),
  report TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX ai_reports_student_created_idx ON ai_reports (student_id, created_at);
CREATE INDEX ai_reports_session_idx ON ai_reports (session_id);

CREATE TABLE achievements (
  student_id TEXT NOT NULL REFERENCES students (id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (student_id, badge_key)
);

-- One row per student: total time spent and sessions completed.
CREATE VIEW student_stats AS
SELECT
  s.id AS student_id,
  COALESCE(SUM(a.time_ms), 0) AS total_time_ms,
  COUNT(DISTINCT a.session_id) AS sessions_with_attempts
FROM students s
LEFT JOIN attempts a ON a.student_id = s.id
GROUP BY s.id;
