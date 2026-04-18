import * as fs from 'fs';
import * as path from 'path';
import { execSync } from 'child_process';
import { logger } from '../logging';
import { addLog } from '../database/db';

const BLOCKED_PATHS = ['/school/', '/wycliffe/', '/etc/', '/usr/', '/root/'];

function isPathAllowed(filePath: string): boolean {
  if (!filePath || typeof filePath !== 'string') {
    return false;
  }

  if (filePath.includes('\x00')) {
    return false;
  }

  try {
    const resolved = fs.realpathSync(filePath, { encoding: 'utf-8' });

    for (const blocked of BLOCKED_PATHS) {
      if (resolved.startsWith(blocked)) {
        return false;
      }
    }

    return true;
  } catch (error) {
    const normalized = path.resolve(path.normalize(filePath));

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

export async function executeCodeTool(action: string, params: any, taskId: number): Promise<any> {
  try {
    let result: any = {};

    switch (action) {
      case 'generate': {
        const language = params.language || 'typescript';
        const prompt = params.prompt || params.description;
        const outputPath = params.output || params.path;

        if (!prompt) throw new Error('Code generation prompt is required');

        logger.info('Generating code', { language, taskId });

        // For now, return a message asking Claude to generate the code
        result = {
          success: true,
          message: `Ready to generate ${language} code. Please write the code directly.`,
          language,
        };
        break;
      }

      case 'modify': {
        const filePath = params.path || params.file;
        const description = params.description || params.modification;

        if (!filePath) throw new Error('File path is required');
        if (!description) throw new Error('Modification description is required');

        if (!isPathAllowed(filePath)) {
          throw new Error(`Access denied: ${filePath} is in a blocked directory`);
        }

        if (!fs.existsSync(filePath)) {
          throw new Error(`File not found: ${filePath}`);
        }

        const stats = fs.statSync(filePath);
        if (stats.size > 10 * 1024 * 1024) {
          throw new Error(`File too large: ${(stats.size / 1024 / 1024).toFixed(2)}MB (max 10MB)`);
        }

        logger.info('Modifying code', { filePath, taskId });
        const content = fs.readFileSync(filePath, 'utf-8');

        result = {
          success: true,
          message: `Ready to modify ${filePath}`,
          currentContent: content,
          description,
        };
        break;
      }

      case 'search': {
        const pattern = params.pattern || params.search;
        const globPattern = params.glob || '**/*.ts';

        if (!pattern) throw new Error('Search pattern is required');

        // Validate pattern is not a regex injection
        if (pattern.length > 500) throw new Error('Pattern too long (max 500 chars)');

        logger.info('Searching codebase', { pattern, glob: globPattern, taskId });

        // Execute grep with proper escaping via shell quoting
        try {
          // Use grep with literal pattern (-F flag for literal string, not regex)
          // This is safer but user might want regex - add regex mode later if needed
          const safePattern = pattern.replace(/'/g, "'\\''");
          const safeGlob = globPattern.replace(/'/g, "'\\''").replace(/\*\*/g, '*');
          const command = `grep -r -F '${safePattern}' --include='${safeGlob}' . 2>/dev/null | head -20`;
          const results = execSync(command, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });

          result = {
            success: true,
            matches: results.split('\n').filter(line => line.trim()),
            pattern,
          };
        } catch {
          result = {
            success: true,
            matches: [],
            pattern,
            message: 'No matches found',
          };
        }
        break;
      }

      default:
        throw new Error(`Unknown code action: ${action}`);
    }

    addLog({
      task_id: taskId,
      message: `Code tool: ${action} - ${result.message || 'success'}`,
      severity: 'INFO',
    });

    return result;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Code tool error', { action, taskId, error: errorMessage });

    addLog({
      task_id: taskId,
      message: `Code tool error: ${action} - ${errorMessage}`,
      severity: 'ERROR',
    });

    throw error;
  }
}
