import * as fs from 'fs';
import * as path from 'path';
import { Config } from './types';

export function loadConfig(): Config {
  // Load from .env file
  const envPath = path.join(__dirname, '..', '.env');

  if (!fs.existsSync(envPath)) {
    throw new Error(`.env file not found at ${envPath}. Run 'npm run setup' first.`);
  }

  const env = parseEnv(fs.readFileSync(envPath, 'utf-8'));

  // Parse whitelisted senders
  const whitelistStr = env.WHITELISTED_SENDERS || '';
  const whitelistedSenders = whitelistStr
    .split(',')
    .map((email) => email.toLowerCase().trim())
    .filter((email) => email.length > 0);

  return {
    imap: {
      host: env.IMAP_HOST || 'imap.gmail.com',
      user: env.IMAP_USER || '',
      password: env.IMAP_PASSWORD || '',
      port: parseInt(env.IMAP_PORT || '993', 10),
      tls: env.IMAP_TLS !== 'false',
    },
    smtp: {
      host: env.SMTP_HOST || 'smtp.gmail.com',
      user: env.SMTP_USER || '',
      password: env.SMTP_PASSWORD || '',
      port: parseInt(env.SMTP_PORT || '587', 10),
      secure: env.SMTP_SECURE !== 'false',
    },
    agent_email: env.AGENT_EMAIL || 'agent@example.com',
    anthropic_api_key: env.ANTHROPIC_API_KEY || '',
    database_path: env.DATABASE_PATH || './data/agent.db',
    logs_dir: env.LOGS_DIR || './logs',
    log_level: env.LOG_LEVEL || 'info',
    limits: {
      maxReadSize: parseInt(env.MAX_READ_SIZE || String(10 * 1024 * 1024), 10),
      maxWriteSize: parseInt(env.MAX_WRITE_SIZE || String(5 * 1024 * 1024), 10),
      cliTimeout: parseInt(env.CLI_TIMEOUT || '30000', 10),
      maxIterations: parseInt(env.MAX_ITERATIONS || '10', 10),
      maxPatternLength: parseInt(env.MAX_PATTERN_LENGTH || '500', 10),
    },
    whitelistedSenders,
  };
}

function parseEnv(content: string): Record<string, string> {
  const env: Record<string, string> = {};

  for (const line of content.split('\n')) {
    if (!line.trim() || line.startsWith('#')) continue;

    const match = line.match(/^([^=]+)=(.*)$/);
    if (match) {
      const key = match[1].trim();
      const value = match[2].trim().replace(/^["']|["']$/g, '');
      env[key] = value;
    }
  }

  return env;
}

export function validateConfig(config: Config): void {
  const required = ['imap.user', 'imap.password', 'smtp.user', 'smtp.password', 'anthropic_api_key'];

  for (const field of required) {
    const [section, key] = field.split('.');
    if (section === 'anthropic_api_key') {
      if (!config.anthropic_api_key) {
        throw new Error(`Configuration error: ANTHROPIC_API_KEY is required`);
      }
    } else {
      const value = (config[section as keyof Config] as any)?.[key];
      if (!value) {
        throw new Error(`Configuration error: ${field} is required`);
      }
    }
  }
}
