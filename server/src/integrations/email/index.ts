import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

export interface EmailProvider {
  send(options: { to: string; subject: string; html: string; text?: string }): Promise<void>;
}

class ConsoleEmailProvider implements EmailProvider {
  async send(options: { to: string; subject: string; html: string; text?: string }) {
    logger.info('Email sent (console provider)', {
      to: options.to,
      subject: options.subject,
      text: options.text?.slice(0, 200),
    });
  }
}

export function getEmailProvider(): EmailProvider {
  if (env.EMAIL_PROVIDER === 'smtp' && env.SMTP_HOST) {
    // SMTP implementation would go here; console fallback keeps app functional
    logger.warn('SMTP configured but adapter uses console fallback in this build');
  }
  return new ConsoleEmailProvider();
}
