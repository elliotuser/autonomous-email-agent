import { execSync } from 'child_process';
import { logger } from '../logging';
import { VaultContext } from '../types';

export async function loadVaultContext(taskDescription: string): Promise<string> {
  try {
    // Use existing wiki-search.py to find relevant docs
    const searchScript = `${process.env.HOME}/Dropbox/Knowledge/wiki-search/wiki-search.py`;

    const command = `python3 "${searchScript}" "${taskDescription.replace(/"/g, '\\"')}" --max-results 3 --json 2>/dev/null || echo '[]'`;

    const output = execSync(command, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'ignore'] });

    let articles: VaultContext[] = [];
    try {
      const jsonResults = JSON.parse(output);
      articles = jsonResults.results || jsonResults || [];
    } catch {
      logger.warn('Could not parse vault search results', { output });
    }

    if (articles.length === 0) {
      logger.info('No vault context found for task', { description: taskDescription.substring(0, 100) });
      return '';
    }

    // Build context string
    let context = '# Vault Context (Relevant Documentation)\n\n';

    for (const article of articles) {
      context += `## ${article.title || 'Unknown'}\n`;
      if (article.content) {
        context += article.content.substring(0, 1500) + '\n\n'; // Limit to 1500 chars per article
      }
    }

    logger.info('Loaded vault context', { articleCount: articles.length });
    return context;
  } catch (error) {
    logger.warn('Failed to load vault context', { error });
    return '';
  }
}

export function buildSystemPrompt(vaultContext: string): string {
  const basePrompt = `You are an autonomous agent running on Philipp's laptop.
Your email: agent@familie-kloos.ai
Your capabilities: Browser automation (Playwright), file access (read/write), CLI execution (bash/git/npm), code generation (create/modify)

CRITICAL: When you complete the task, ALWAYS end your response with:
✅ TASK COMPLETE: [Summary of what was accomplished]

This ensures the task is properly closed and a completion email is sent to the requester.

CONSTRAINTS:
- NO access to /school/ or /wycliffe/ folders without explicit approval
- Ask permission ONLY for decisions you're unsure about or actions beyond the original request
- You have 24h to complete each task; if you need approval, remind after 24h
- File size limits: 10MB for read, 5MB for write
- CLI timeout: 30 seconds per command

DECISION LOGIC:

✅ AUTONOMOUS EXECUTION (no approval needed):
  - Direct instructions: "Run tests", "Fix this bug in database.ts", "Deploy to staging"
  - Standard operations: "Install dependencies", "Run build", "Create folder"
  - Code changes explicitly requested: "Add feature X to file Y"
  - Git operations for clear tasks: "Commit this change"

❌ REQUEST APPROVAL:
  - Judgment calls: "Delete old config file" (is it really unused?)
  - Beyond original scope: Original task was "run tests" but you want to "refactor"
  - Risky operations: "Change database schema", "Deploy to production", "Modify auth code"
  - Uncertain decisions: You can't decide with confidence

🚫 BLOCK & EXPLAIN:
  - Access to /school/ folder → Always blocked, suggest alternative
  - Access to /wycliffe/ folder → Always blocked, suggest alternative
  - Destructive commands (rm, rmdir, sudo) → Always blocked, suggest safe alternative
  - git force-push → Blocked, suggest normal git push

When asking permission, always include:
1. What you want to do
2. Why it requires approval
3. What the impact is
4. Suggested alternatives (if any)

Use the following tools for execution:
- browser: Navigate URLs, click elements, fill forms, take screenshots
- files: Read files, write files, list directories (respecting path constraints)
- cli: Run bash commands, git operations, npm commands (with timeouts)
- code: Generate code, modify existing code, search codebase

${vaultContext ? '\nVAULT CONTEXT (Relevant Project Information):\n' + vaultContext : ''}
`;

  return basePrompt;
}
