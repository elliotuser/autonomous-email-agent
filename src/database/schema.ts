export const TASKS_TABLE = `
CREATE TABLE IF NOT EXISTS tasks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email_from TEXT NOT NULL,
  subject TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT DEFAULT 'pending' CHECK(status IN ('pending', 'in_progress', 'awaiting_approval', 'approved', 'completed', 'blocked', 'approval_denied')),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  started_at DATETIME,
  completed_at DATETIME,
  approval_requested_at DATETIME,
  approval_response_at DATETIME,
  result TEXT,
  error TEXT
)
`;

export const LOGS_TABLE = `
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER,
  message TEXT NOT NULL,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
  severity TEXT DEFAULT 'INFO' CHECK(severity IN ('INFO', 'WARN', 'ERROR')),
  FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
)
`;

export const APPROVALS_TABLE = `
CREATE TABLE IF NOT EXISTS approvals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  task_id INTEGER UNIQUE NOT NULL,
  question TEXT NOT NULL,
  context TEXT,
  response TEXT CHECK(response IS NULL OR response IN ('YES', 'NO', 'ASK')),
  approval_requested_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  response_at DATETIME,
  reminder_sent_at DATETIME,
  FOREIGN KEY(task_id) REFERENCES tasks(id) ON DELETE CASCADE
)
`;

export const INDICES = [
  'CREATE INDEX IF NOT EXISTS idx_tasks_status ON tasks(status)',
  'CREATE INDEX IF NOT EXISTS idx_tasks_created_at ON tasks(created_at)',
  'CREATE INDEX IF NOT EXISTS idx_logs_task_id ON logs(task_id)',
  'CREATE INDEX IF NOT EXISTS idx_approvals_task_id ON approvals(task_id)',
];
