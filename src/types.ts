// Core type definitions for autonomous email agent

export interface EmailMessage {
  from: string;
  subject: string;
  body: string;
  date: Date;
  uid: number;
}

export interface Task {
  id?: number;
  email_from: string;
  subject: string;
  body: string;
  status: TaskStatus;
  created_at?: Date;
  started_at?: Date | null;
  completed_at?: Date | null;
  approval_requested_at?: Date | null;
  approval_response_at?: Date | null;
  result?: string;
  error?: string;
}

export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'awaiting_approval'
  | 'approved'
  | 'completed'
  | 'blocked'
  | 'approval_denied';

export interface ApprovalRequest {
  id?: number;
  task_id: number;
  question: string;
  context: string;
  response?: 'YES' | 'NO' | 'ASK';
  approval_requested_at?: Date;
  response_at?: Date | null;
  reminder_sent_at?: Date | null;
}

export interface Log {
  id?: number;
  task_id?: number;
  message: string;
  timestamp?: Date;
  severity: 'INFO' | 'WARN' | 'ERROR';
}

export interface ToolCall {
  name: 'browser' | 'files' | 'cli' | 'code';
  action: string;
  params: Record<string, unknown>;
}

export interface ToolResult {
  success: boolean;
  output?: string;
  error?: string;
  screenshots?: string[];
}

export interface VaultContext {
  title: string;
  path: string;
  relevance: number;
  content: string;
}

export interface ClaudeMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface Config {
  imap: {
    host: string;
    user: string;
    password: string;
    port: number;
    tls: boolean;
  };
  smtp: {
    host: string;
    user: string;
    password: string;
    port: number;
    secure: boolean;
  };
  agent_email: string;
  anthropic_api_key: string;
  database_path: string;
  logs_dir: string;
  log_level: string;
  limits: {
    maxReadSize: number; // bytes
    maxWriteSize: number; // bytes
    cliTimeout: number; // milliseconds
    maxIterations: number;
    maxPatternLength: number;
  };
  whitelistedSenders: string[];
}
