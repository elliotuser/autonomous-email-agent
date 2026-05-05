import { logger } from '../logging';

// Load whitelisted senders from environment variable
function getWhitelistedSenders(): string[] {
  const whitelistEnv = process.env.WHITELISTED_SENDERS || '';

  if (!whitelistEnv.trim()) {
    logger.error('WHITELISTED_SENDERS environment variable not set');
    throw new Error('WHITELISTED_SENDERS environment variable is required');
  }

  // Parse comma-separated list and trim each email
  return whitelistEnv
    .split(',')
    .map((email) => email.toLowerCase().trim())
    .filter((email) => email.length > 0);
}

export function isValidSender(email: string): boolean {
  try {
    const whitelisted = getWhitelistedSenders();

    // Extract email from "Display Name <email@example.com>" format
    let normalizedEmail = email.toLowerCase().trim();
    const match = normalizedEmail.match(/<(.+?)>/);
    if (match) {
      normalizedEmail = match[1].toLowerCase().trim();
    }

    for (const whitelistedAddr of whitelisted) {
      if (normalizedEmail === whitelistedAddr) {
        logger.info('Email validated', { from: normalizedEmail });
        return true;
      }
    }

    logger.warn('Email rejected - sender not whitelisted', { from: normalizedEmail });
    return false;
  } catch (error) {
    logger.error('Error validating sender', { error, from: email });
    return false;
  }
}

export function getConfiguredSenders(): string[] {
  try {
    return getWhitelistedSenders();
  } catch {
    return [];
  }
}
