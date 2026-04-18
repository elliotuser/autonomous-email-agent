import { EmailMessage } from '../types';
import { logger } from '../logging';

export function parseEmailToTask(email: EmailMessage) {
  return {
    email_from: email.from,
    subject: email.subject,
    body: email.body,
    status: 'pending' as const,
  };
}

export function extractTaskDescription(email: EmailMessage): string {
  // Combine subject and body for better context
  let description = email.subject;

  if (email.body && email.body.trim()) {
    description += '\n\n' + email.body.substring(0, 2000); // Limit to 2000 chars
  }

  return description;
}

export function parseReplyResponse(body: string): 'YES' | 'NO' | 'ASK' | null {
  const normalized = body.toLowerCase().trim();

  if (normalized.startsWith('yes') || normalized.startsWith('y')) {
    return 'YES';
  } else if (normalized.startsWith('no') || normalized.startsWith('n')) {
    return 'NO';
  } else if (normalized.startsWith('ask')) {
    return 'ASK';
  }

  logger.warn('Could not parse reply response', { body: normalized });
  return null;
}
