import * as path from 'path';
import * as fs from 'fs';
import * as dotenv from 'dotenv';

// Load .env file at startup
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

import { loadConfig, validateConfig } from './config';
import { initializeLogger, logger } from './logging';
import { initializeDatabase, getPendingTasks, closeDatabase } from './database/db';
import { initializeImapListener, startListening, closeImapConnection } from './email/imap-listener';
import { initializeEmailResponder } from './email/email-responder';
import { runAgentLoop } from './agent/agentic-loop';
import { processPendingApprovals, handleApprovalResponse } from './email/multi-turn-handler';
import { EmailMessage } from './types';

async function main() {
  try {
    // Load configuration
    const config = loadConfig();
    validateConfig(config);

    logger.info('Autonomous Email Agent starting', { email: config.agent_email });

    // Initialize database
    const dbPath = path.resolve(config.database_path);
    initializeDatabase(dbPath);
    logger.info('Database initialized', { path: dbPath });

    // Initialize email system
    initializeEmailResponder(config);
    const onEmailReceived = async (email: EmailMessage) => {
      // When a new email is received, process any existing pending tasks
      const pendingTasks = getPendingTasks();
      for (const task of pendingTasks) {
        // Check if this might be a reply to a pending approval
        if (email.subject.toLowerCase().includes(`task #${task.id}`)) {
          logger.info('Processing approval response', { taskId: task.id, from: email.from });
          await handleApprovalResponse(task.id!, email.body);
        } else if (task.status === 'pending' || task.status === 'approved') {
          // Run agent loop for pending task
          logger.info('Starting agent loop for task', { taskId: task.id });
          await runAgentLoop(task.id!);
        }
      }
    };

    await initializeImapListener(config, onEmailReceived);

    // Connect IMAP and start listening
    logger.info('Connecting to IMAP server', { host: config.imap.host });
    await startListening(config, onEmailReceived);

    // Process existing pending approvals every 5 minutes
    setInterval(async () => {
      try {
        await processPendingApprovals();
      } catch (error) {
        logger.error('Error processing pending approvals', { error });
      }
    }, 5 * 60 * 1000);

    // Process pending tasks every minute
    setInterval(async () => {
      try {
        const pendingTasks = getPendingTasks();

        for (const task of pendingTasks) {
          if (task.status === 'pending' || task.status === 'approved') {
            logger.info('Processing pending task', { taskId: task.id, status: task.status });
            await runAgentLoop(task.id!);
          }
        }
      } catch (error) {
        logger.error('Error processing pending tasks', { error });
      }
    }, 60 * 1000); // 1 minute

    logger.info('Agent listening for emails', { email: config.agent_email });

    // Handle graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Shutting down gracefully');
      await closeImapConnection();
      closeDatabase();
      process.exit(0);
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error('Fatal error', { error: errorMessage });
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main();
}

export { main };
