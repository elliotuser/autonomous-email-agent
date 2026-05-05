import { ImapFlow } from 'imapflow';
import { simpleParser } from 'mailparser';
import { Config, EmailMessage } from '../types';
import { logger } from '../logging';
import { isValidSender } from './sender-validator';
import { createTask } from '../database/db';
import { parseEmailToTask } from './email-parser';
import { sendAcknowledgment } from './email-responder';

let imap: ImapFlow | null = null;
let lastSeenUid = 0;
let imapConfig: Config['imap'] | null = null;
let isConnecting = false;

export async function initializeImapListener(config: Config, onEmailReceived?: (email: EmailMessage) => Promise<void>): Promise<ImapFlow> {
  imapConfig = config.imap;
  imap = new ImapFlow({
    host: config.imap.host,
    port: config.imap.port,
    secure: config.imap.tls,
    auth: {
      user: config.imap.user,
      pass: config.imap.password,
    },
  });

  imap.on('error', (err: Error) => {
    logger.error('IMAP error', { error: err.message });
    imap = null;
  });

  imap.on('close', () => {
    logger.info('IMAP connection closed');
    imap = null;
  });

  return imap;
}

export async function startListening(config: Config, onEmailReceived?: (email: EmailMessage) => Promise<void>): Promise<void> {
  if (!imap) {
    throw new Error('IMAP listener not initialized');
  }

  try {
    await imap.connect();
    logger.info('IMAP connected');

    await checkNewMail(onEmailReceived);

    // Check for new mail every 30 seconds with automatic reconnection
    setInterval(async () => {
      try {
        await ensureConnection();
        await checkNewMail(onEmailReceived);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        logger.error('Error during periodic mail check', { error: errorMsg });
      }
    }, 30 * 1000);

    logger.info('INBOX listening for emails');
  } catch (error) {
    logger.error('Failed to start listening', { error });
    throw error;
  }
}

async function ensureConnection(): Promise<void> {
  if (isConnecting) return;

  if (!imap) {
    throw new Error('IMAP not initialized');
  }

  try {
    if (imap.usable) {
      return;
    }

    logger.info('IMAP connection lost, reconnecting...');
    isConnecting = true;

    try {
      await imap.close();
    } catch (e) {
      // ignore close errors
    }

    if (!imapConfig) throw new Error('IMAP config not available');

    imap = new ImapFlow({
      host: imapConfig.host,
      port: imapConfig.port,
      secure: imapConfig.tls,
      auth: {
        user: imapConfig.user,
        pass: imapConfig.password,
      },
    });

    imap.on('error', (err: Error) => {
      logger.error('IMAP error', { error: err.message });
      imap = null;
    });

    imap.on('close', () => {
      logger.info('IMAP connection closed');
      imap = null;
    });

    await imap.connect();
    logger.info('IMAP reconnected successfully');
  } finally {
    isConnecting = false;
  }
}

async function checkNewMail(onEmailReceived?: (email: EmailMessage) => Promise<void>): Promise<void> {
  if (!imap) return;

  try {
    const mailbox = await imap.mailboxOpen('INBOX');
    logger.info('INBOX opened', { messages: mailbox.exists });

    // Search for unseen emails
    const unseenEmails = await imap.search({ seen: false });

    if (!unseenEmails || (typeof unseenEmails === 'object' && unseenEmails.length === 0)) {
      await imap.mailboxClose();
      return;
    }

    logger.info('Found new emails', { count: unseenEmails.length });

    for (const uid of unseenEmails) {
      try {
        const message = await imap.fetchOne(uid, { source: true });
        if (!message || typeof message === 'boolean') continue;

        const source = message.source as Buffer;
        if (!source) continue;

        const parsed = await simpleParser(source);

        const email: EmailMessage = {
          from: parsed.from?.text || 'unknown',
          subject: parsed.subject || '(no subject)',
          body: parsed.text || parsed.html || '',
          date: parsed.date || new Date(),
          uid,
        };

        // Validate sender
        if (!isValidSender(email.from)) {
          logger.info('Ignoring email from non-whitelisted sender', { from: email.from });
          continue;
        }

        // Validate subject (case-insensitive, trim whitespace)
        const normalizedSubject = email.subject.trim().toLowerCase();
        if (normalizedSubject !== 'claude task') {
          logger.info('Ignoring email with invalid subject', { from: email.from, subject: email.subject });
          continue;
        }

        logger.info('Processing valid email', { from: email.from, subject: email.subject });

        // Create task in database
        const taskData = parseEmailToTask(email);
        const taskId = createTask(taskData);

        // Send acknowledgment
        await sendAcknowledgment(email.from, email.subject);

        // Call callback if provided
        if (onEmailReceived) {
          await onEmailReceived(email);
        }

        // Mark as seen
        await imap.messageFlagsAdd(uid, ['\\Seen']);

        logger.info('Email processed successfully', { taskId, from: email.from });
      } catch (error) {
        logger.error('Error processing email', { error, uid });
      }
    }

    await imap.mailboxClose();
  } catch (error) {
    logger.error('Error checking for new mail', { error });
  }
}

export async function closeImapConnection(): Promise<void> {
  if (imap) {
    try {
      await imap.logout();
    } catch (error) {
      logger.error('Error closing IMAP connection', { error });
    }
    imap = null;
    logger.info('IMAP connection closed');
  }
}
