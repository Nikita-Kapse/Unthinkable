CREATE TABLE IF NOT EXISTS jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT,
  description TEXT NOT NULL,
  required_skills TEXT,         -- JSON array as string
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS candidates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  file_name TEXT NOT NULL,
  raw_text TEXT NOT NULL,
  name TEXT,
  email TEXT,
  phone TEXT,
  skills TEXT,                  -- JSON array as string
  experience_years REAL,
  education TEXT,               -- JSON array as string
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS match_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_id INTEGER NOT NULL,
  candidate_id INTEGER NOT NULL,
  score INTEGER NOT NULL,          -- 1-10
  justification TEXT NOT NULL,
  strengths TEXT,                  -- JSON array as string
  gaps TEXT,                       -- JSON array as string
  shortlisted BOOLEAN DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (job_id) REFERENCES jobs(id),
  FOREIGN KEY (candidate_id) REFERENCES candidates(id)
);
