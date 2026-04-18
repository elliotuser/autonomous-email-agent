import { logger } from '../logging';

export type PermissionLevel = 'autonomous' | 'request_approval' | 'blocked';

export function assessPermissionLevel(
  originalInstruction: string,
  proposedAction: string,
  agentReasoning: string
): { level: PermissionLevel; reason: string } {
  // Blocked paths - always block
  const blockedPaths = ['/school/', '/wycliffe/', '/etc/', '/usr/', '/root/'];
  for (const path of blockedPaths) {
    if (proposedAction.toLowerCase().includes(path)) {
      return {
        level: 'blocked',
        reason: `Access to ${path} is restricted for safety reasons`,
      };
    }
  }

  // Blocked commands - always block
  const blockedCommands = ['rm -rf', 'rm ', 'rmdir', 'sudo ', 'mount ', 'git force-push', 'git push --force'];
  const lowerAction = proposedAction.toLowerCase();
  for (const cmd of blockedCommands) {
    if (lowerAction.includes(cmd)) {
      return {
        level: 'blocked',
        reason: `Command '${cmd}' is blocked for safety. Use safe alternatives instead.`,
      };
    }
  }

  // Autonomous actions
  const autonomousKeywords = [
    'run test',
    'run tests',
    'install depend',
    'npm install',
    'npm run',
    'git add',
    'git commit',
    'write file',
    'create file',
    'read file',
    'execute',
    'compile',
    'build',
    'fix bug',
    'fix the',
    'generate code',
    'create folder',
    'make directory',
  ];

  const autonomousBecause = autonomousKeywords.some(kw => lowerAction.toLowerCase().includes(kw));

  if (autonomousBecause) {
    // Check if it's within the original scope
    const scopeMatch = originalInstruction.toLowerCase().includes(proposedAction.split(/\s+/)[0]);
    if (scopeMatch || lowerAction.includes('install') || lowerAction.includes('test') || lowerAction.includes('build')) {
      return {
        level: 'autonomous',
        reason: 'Direct instruction, standard operation, within scope',
      };
    }
  }

  // Default to requesting approval for uncertain decisions
  return {
    level: 'request_approval',
    reason: 'Judgment call or decision beyond original scope - needs approval',
  };
}

export function formatApprovalQuestion(proposedAction: string, reasoning: string): string {
  return `I want to: ${proposedAction}

Reason: ${reasoning}

Should I proceed? Please reply with: YES, NO, or ASK for clarification`;
}

export function shouldRequestApproval(level: PermissionLevel): boolean {
  return level === 'request_approval';
}

export function shouldBlock(level: PermissionLevel): boolean {
  return level === 'blocked';
}

export function getBlockReason(level: PermissionLevel, reason: string): string {
  if (level === 'blocked') {
    return `I cannot proceed: ${reason}

However, I can suggest alternatives or ask you for explicit permission if needed.`;
  }
  return '';
}
