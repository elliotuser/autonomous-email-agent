import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../logging';
import { addLog } from '../database/db';
import { loadConfig } from '../config';

const BLOCKED_PATHS = ['/school/', '/wycliffe/', '/etc/', '/usr/', '/root/'];

function getFileLimits(): { maxRead: number; maxWrite: number } {
  try {
    const config = loadConfig();
    return {
      maxRead: config.limits.maxReadSize,
      maxWrite: config.limits.maxWriteSize,
    };
  } catch {
    return {
      maxRead: 10 * 1024 * 1024,
      maxWrite: 5 * 1024 * 1024,
    };
  }
}

function isPathAllowed(filePath: string): boolean {
  // Validate basic path constraints
  if (!filePath || typeof filePath !== 'string') {
    return false;
  }

  // Reject null bytes and other suspicious characters
  if (filePath.includes('\x00')) {
    return false;
  }

  try {
    // Resolve to absolute path and dereference symlinks
    const resolved = fs.realpathSync(filePath, { encoding: 'utf-8' });

    // Check if resolved path is in blocked directories
    for (const blocked of BLOCKED_PATHS) {
      if (resolved.startsWith(blocked)) {
        return false;
      }
    }

    return true;
  } catch (error) {
    // If file doesn't exist yet (write case), use normalized absolute path
    const normalized = path.resolve(path.normalize(filePath));

    // Verify normalization didn't produce an unexpected path
    if (!normalized || normalized === '/') {
      return false;
    }

    for (const blocked of BLOCKED_PATHS) {
      if (normalized.startsWith(blocked)) {
        return false;
      }
    }

    return true;
  }
}

export async function executeFileTool(action: string, params: any, taskId: number): Promise<any> {
  try {
    let result: any = {};

    switch (action) {
      case 'read': {
        const filePath = params.path || params.file;
        if (!filePath) throw new Error('File path is required');

        if (!isPathAllowed(filePath)) {
          throw new Error(`Access denied: ${filePath} is in a blocked directory`);
        }

        if (!fs.existsSync(filePath)) {
          throw new Error(`File not found: ${filePath}`);
        }

        const stats = fs.statSync(filePath);
        const limits = getFileLimits();
        if (stats.size > limits.maxRead) {
          throw new Error(`File too large: ${(stats.size / 1024 / 1024).toFixed(2)}MB (max ${(limits.maxRead / 1024 / 1024).toFixed(1)}MB)`);
        }

        logger.info('Reading file', { filePath, taskId });
        const content = fs.readFileSync(filePath, 'utf-8');

        result = {
          success: true,
          content,
          size: stats.size,
          path: filePath,
        };
        break;
      }

      case 'write': {
        const filePath = params.path || params.file;
        const content = params.content || params.data;

        if (!filePath) throw new Error('File path is required');
        if (content === undefined) throw new Error('Content is required');

        if (!isPathAllowed(filePath)) {
          throw new Error(`Access denied: ${filePath} is in a blocked directory`);
        }

        const contentStr = String(content);
        const limits = getFileLimits();
        if (contentStr.length > limits.maxWrite) {
          throw new Error(`Content too large: ${(contentStr.length / 1024 / 1024).toFixed(2)}MB (max ${(limits.maxWrite / 1024 / 1024).toFixed(1)}MB)`);
        }

        // Ensure directory exists
        const dir = path.dirname(filePath);
        if (!fs.existsSync(dir)) {
          fs.mkdirSync(dir, { recursive: true });
        }

        logger.info('Writing file', { filePath, size: contentStr.length, taskId });
        fs.writeFileSync(filePath, contentStr, 'utf-8');

        result = {
          success: true,
          message: `File written: ${filePath}`,
          size: contentStr.length,
          path: filePath,
        };
        break;
      }

      case 'list_dir': {
        const dirPath = params.path || params.dir || '.';

        if (!isPathAllowed(dirPath)) {
          throw new Error(`Access denied: ${dirPath} is in a blocked directory`);
        }

        if (!fs.existsSync(dirPath)) {
          throw new Error(`Directory not found: ${dirPath}`);
        }

        logger.info('Listing directory', { dirPath, taskId });
        const entries = fs.readdirSync(dirPath, { withFileTypes: true });

        const files = entries.map(entry => ({
          name: entry.name,
          type: entry.isDirectory() ? 'directory' : 'file',
        }));

        result = {
          success: true,
          files,
          path: dirPath,
          count: files.length,
        };
        break;
      }

      default:
        throw new Error(`Unknown file action: ${action}`);
    }

    addLog({
      task_id: taskId,
      message: `File tool: ${action} - ${result.message || 'success'}`,
      severity: 'INFO',
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('File tool error', { action, taskId, error: errorMessage });

    addLog({
      task_id: taskId,
      message: `File tool error: ${action} - ${errorMessage}`,
      severity: 'ERROR',
    });

    throw error;
  }
}
