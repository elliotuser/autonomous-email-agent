import * as Imap from 'imap';
import { simpleParser } from 'mailparser';
import { Config, EmailMessage } from '../types';
import { logger } from '../logging';
import { isValidSender } from './sender-validator';
import { createTask } from '../database/db';
import { parseEmailToTask } from './email-parser';
import { sendAcknowledgment } from './email-responder';

let imap: Imap | null = null;

export function initializeImapListener(config: Config, onEmailReceived?: (email: EmailMessage) => Promise<void>): Imap {
  imap = new Imap({
    user: config.imap.user,
    password: config.imap.password,
    host: config.imap.host,
    port: config.imap.port,
    tls: config.imap.tls,
  });

  imap.on('error', (err: Error) => {
    logger.error('IMAP error', { error: err.message });
  });

  imap.on('end', () => {
    logger.info('IMAP connection ended');
  });

  imap.on('mail', async () => {
    try {
      await checkNewMail(imap!, onEmailReceived);
    } catch (error) {
      logger.error('Error checking for new mail', { error });
    }
  });

  return imap;
}

export async function startListening(config: Config): Promise<void> {
  if (!imap) {
    throw new Error('IMAP listener not initialized');
  }

  return new Promise((resolve, reject) => {
    imap!.openBox('INBOX', false, (err: Error | null) => {
      if (err) {
        logger.error('Failed to open INBOX', { error: err.message });
        reject(err);
        return;
      }

      logger.info('INBOX opened, listening for emails');

      // Watch for new mail
      imap!.setFlags([], '\\Seen', (err: Error | null) => {
        if (err) {
          logger.warn('Could not mark initial emails as seen', { error: err.message });
        }
      });

      // Check for new mail every 2 minutes
      setInterval(async () => {
        try {
          await checkNewMail(imap!);
        } catch (error) {
          logger.error('Error during periodic mail check', { error });
        }
      }, 2 * 60 * 1000); // 2 minutes

      // Also listen for real-time notifications
      imap!.on('mail', async () => {
        try {
          await checkNewMail(imap!);
        } catch (error) {
          logger.error('Error processing new mail event', { error });
        }
      });

      resolve();
    });
  });
}

async function checkNewMail(connection: Imap, onEmailReceived?: (email: EmailMessage) => Promise<void>): Promise<void> {
  return new Promise((resolve, reject) => {
    // Search for unseen emails
    connection.search(['UNSEEN'], (err: Error | null, results: number[]) => {
      if (err) {
        logger.error('IMAP search error', { error: err.message });
        reject(err);
        return;
      }

      if (!results || results.length === 0) {
        resolve();
        return;
      }

      logger.info('Found new emails', { count: results.length });

      const f = connection.fetch(results, { bodies: '' });

      f.on('message', (msg, seqno) => {
        simpleParser(msg, {}, async (err, parsed) => {
          if (err) {
            logger.error('Error parsing email', { error: err.message });
            return;
          }

          try {
            const email: EmailMessage = {
              from: parsed.from?.text || 'unknown',
              subject: parsed.subject || '(no subject)',
              body: parsed.text || parsed.html || '',
              date: parsed.date || new Date(),
              uid: seqno,
            };

            // Validate sender
            if (!isValidSender(email.from)) {
              logger.info('Ignoring email from non-whitelisted sender', { from: email.from });
              return;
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

            logger.info('Email processed successfully', { taskId, from: email.from });
          } catch (error) {
            logger.error('Error processing email', { error });
          }
        });
      });

      f.on('error', (err: Error) => {
        logger.error('Error fetching email', { error: err.message });
        reject(err);
      });

      f.on('end', () => {
        resolve();
      });
    });
  });
}

export function closeImapConnection(): void {
  if (imap) {
    imap.end();
    imap = null;
    logger.info('IMAP connection closed');
  }
}
