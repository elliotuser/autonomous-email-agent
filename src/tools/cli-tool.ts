import { execSync, exec } from 'child_process';
import { logger } from '../logging';
import { addLog } from '../database/db';
import { loadConfig } from '../config';

const WHITELISTED_COMMANDS = ['bash', 'sh', 'git', 'npm', 'node', 'python3', 'python', 'curl', 'wget', 'tsc', 'jest'];
const BLOCKED_COMMANDS = ['sudo', 'rm', 'rmdir', 'mount', 'chown', 'chmod', 'dd', 'mkfs'];

function getCLITimeout(): number {
  try {
    const config = loadConfig();
    return config.limits.cliTimeout;
  } catch {
    return 30000; // fallback
  }
}

function isCommandAllowed(command: string): boolean {
  const normalized = command.trim();

  // Extract the first token (command name)
  const tokens = normalized.split(/\s+/);
  if (tokens.length === 0) return false;

  const firstToken = tokens[0].toLowerCase();

  // Check if first token is in blocked commands
  if (BLOCKED_COMMANDS.includes(firstToken)) {
    return false;
  }

  // Check if first token is in whitelisted commands
  // Must be exact match (not startsWith) - prevents "git --upload-pack=/bin/sh" bypass
  for (const allowed of WHITELISTED_COMMANDS) {
    if (firstToken === allowed) {
      return true;
    }
  }

  return false;
}

export async function executeCliTool(action: string, params: any, taskId: number): Promise<any> {
  return new Promise((resolve, reject) => {
    try {
      let command = '';
      let cwd = process.cwd();

      if (action === 'bash' || action === 'sh') {
        command = params.command || params.cmd;
      } else if (action === 'git') {
        command = `git ${params.args || params.command || ''}`;
      } else if (action === 'npm') {
        command = `npm ${params.args || params.command || ''}`;
      } else {
        throw new Error(`Unknown CLI action: ${action}`);
      }

      if (!command) {
        throw new Error('Command is required');
      }

      if (!isCommandAllowed(command)) {
        throw new Error(`Command not allowed: ${command}`);
      }

      logger.info('Executing CLI command', { action, command: command.substring(0, 100), taskId });

      // Set working directory if provided
      if (params.cwd) {
        cwd = params.cwd;
      }

      // Execute with timeout
      const cliTimeout = getCLITimeout();
      const timeout = setTimeout(() => {
        reject(new Error(`Command timeout after ${cliTimeout}ms`));
      }, cliTimeout);

      exec(command, { cwd, timeout: CLI_TIMEOUT }, (error, stdout, stderr) => {
        clearTimeout(timeout);

        const output = {
          success: !error,
          stdout: stdout || '',
          stderr: stderr || '',
          error: error ? error.message : undefined,
        };

        if (error && !error.message.includes('timeout')) {
          logger.warn('CLI command error', { command, error: error.message, taskId });
        } else {
          logger.info('CLI command executed', { command, taskId });
        }

        addLog({
          task_id: taskId,
          message: `CLI: ${action} - ${output.success ? 'success' : 'error'}`,
          severity: output.success ? 'INFO' : 'WARN',
        });

        resolve(output);
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('CLI tool error', { action, taskId, error: errorMessage });

      addLog({
        task_id: taskId,
        message: `CLI error: ${action} - ${errorMessage}`,
        severity: 'ERROR',
      });

      reject(error);
    }
  });
}
