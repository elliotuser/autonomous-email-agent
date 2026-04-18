import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';
import { logger } from '../logging';
import { TASKS_TABLE, LOGS_TABLE, APPROVALS_TABLE, INDICES } from './schema';
import { Task, Log, ApprovalRequest } from '../types';

let db: Database.Database | null = null;

export function initializeDatabase(databasePath: string): Database.Database {
  // Ensure directory exists
  const dir = path.dirname(databasePath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(databasePath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  // Create tables
  db.exec(TASKS_TABLE);
  db.exec(LOGS_TABLE);
  db.exec(APPROVALS_TABLE);

  // Create indices
  for (const indexSql of INDICES) {
    db.exec(indexSql);
  }

  logger.info('Database initialized', { path: databasePath });
  return db;
}

export function getDatabase(): Database.Database {
  if (!db) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return db;
}

// Task operations
export function createTask(task: Task): number {
  const database = getDatabase();
  const stmt = database.prepare(`
    INSERT INTO tasks (email_from, subject, body, status)
    VALUES (?, ?, ?, ?)
  `);

  const result = stmt.run(task.email_from, task.subject, task.body, task.status);
  return result.lastInsertRowid as number;
}

export function getTask(id: number): Task | null {
  const database = getDatabase();
  const stmt = database.prepare('SELECT * FROM tasks WHERE id = ?');
  return stmt.get(id) as Task | null;
}

export function getPendingTasks(): Task[] {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM tasks
    WHERE status IN ('pending', 'awaiting_approval', 'approved')
    ORDER BY created_at ASC
  `);
  return stmt.all() as Task[];
}

export function updateTaskStatus(id: number, status: string): void {
  const database = getDatabase();
  const stmt = database.prepare('UPDATE tasks SET status = ? WHERE id = ?');
  stmt.run(status, id);
}

export function completeTask(id: number, result: string): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    UPDATE tasks
    SET status = 'completed', completed_at = CURRENT_TIMESTAMP, result = ?
    WHERE id = ?
  `);
  stmt.run(result, id);
}

export function failTask(id: number, error: string): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    UPDATE tasks
    SET status = 'blocked', error = ?
    WHERE id = ?
  `);
  stmt.run(error, id);
}

export function startTask(id: number): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    UPDATE tasks
    SET status = 'in_progress', started_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  stmt.run(id);
}

// Log operations
export function addLog(log: Log): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    INSERT INTO logs (task_id, message, severity)
    VALUES (?, ?, ?)
  `);
  stmt.run(log.task_id, log.message, log.severity);
}

export function getTaskLogs(taskId: number): Log[] {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM logs
    WHERE task_id = ?
    ORDER BY timestamp DESC
  `);
  return stmt.all(taskId) as Log[];
}

// Approval operations
export function createApproval(approval: ApprovalRequest): number {
  const database = getDatabase();
  const stmt = database.prepare(`
    INSERT INTO approvals (task_id, question, context)
    VALUES (?, ?, ?)
  `);

  const result = stmt.run(approval.task_id, approval.question, approval.context);

  // Update task status
  updateTaskStatus(approval.task_id, 'awaiting_approval');

  const now = new Date();
  const updateStmt = database.prepare(`
    UPDATE tasks
    SET approval_requested_at = ?
    WHERE id = ?
  `);
  updateStmt.run(now.toISOString(), approval.task_id);

  return result.lastInsertRowid as number;
}

export function getApprovalForTask(taskId: number): ApprovalRequest | null {
  const database = getDatabase();
  const stmt = database.prepare('SELECT * FROM approvals WHERE task_id = ?');
  return stmt.get(taskId) as ApprovalRequest | null;
}

export function getPendingApprovals(): ApprovalRequest[] {
  const database = getDatabase();
  const stmt = database.prepare(`
    SELECT * FROM approvals
    WHERE response_at IS NULL
    ORDER BY approval_requested_at ASC
  `);
  return stmt.all() as ApprovalRequest[];
}

export function respondToApproval(approvalId: number, response: string): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    UPDATE approvals
    SET response = ?, response_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  stmt.run(response, approvalId);

  // Get task_id and update task status
  const approval = database.prepare('SELECT task_id FROM approvals WHERE id = ?').get(approvalId) as ApprovalRequest;
  if (response === 'YES') {
    updateTaskStatus(approval.task_id, 'approved');
  } else if (response === 'NO') {
    updateTaskStatus(approval.task_id, 'approval_denied');
  }
}

export function recordReminderSent(approvalId: number): void {
  const database = getDatabase();
  const stmt = database.prepare(`
    UPDATE approvals
    SET reminder_sent_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `);
  stmt.run(approvalId);
}

export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
    logger.info('Database closed');
  }
}
