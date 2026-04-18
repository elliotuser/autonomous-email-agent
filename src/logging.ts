import * as winston from 'winston';
import * as path from 'path';
import * as fs from 'fs';

export function initializeLogger(logsDir: string, logLevel: string): winston.Logger {
  // Ensure logs directory exists
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true });
  }

  const logger = winston.createLogger({
    level: logLevel,
    format: winston.format.combine(
      winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
      winston.format.errors({ stack: true }),
      winston.format.splat(),
      winston.format.json()
    ),
    defaultMeta: { service: 'autonomous-email-agent' },
    transports: [
      // File for all logs
      new winston.transports.File({
        filename: path.join(logsDir, 'agent.log'),
        maxsize: 10485760, // 10MB
        maxFiles: 5,
      }),
      // File for errors only
      new winston.transports.File({
        filename: path.join(logsDir, 'error.log'),
        level: 'error',
        maxsize: 10485760,
        maxFiles: 5,
      }),
    ],
  });

  // Add console transport in development
  if (process.env.NODE_ENV !== 'production') {
    logger.add(
      new winston.transports.Console({
        format: winston.format.combine(
          winston.format.colorize(),
          winston.format.simple()
        ),
      })
    );
  }

  return logger;
}

export const logger = initializeLogger('./logs', 'info');
