
import { Resend } from 'resend';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

export interface EmailProvider {
  send(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<void>;
}

class ConsoleEmailProvider implements EmailProvider {
  async send(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<void> {
    logger.info('Email sent (console provider)', {
      to: options.to,
      subject: options.subject,
      text: options.text?.slice(0, 200),
    });
  }
}

class ResendEmailProvider implements EmailProvider {
  private readonly resend: Resend;

  constructor(apiKey: string) {
    this.resend = new Resend(apiKey);
  }

  async send(options: {
    to: string;
    subject: string;
    html: string;
    text?: string;
  }): Promise<void> {
    const { data, error } = await this.resend.emails.send({
      from: env.EMAIL_FROM,
      to: options.to,
      subject: options.subject,
      html: options.html,
      ...(options.text ? { text: options.text } : {}),
    });

    if (error) {
      logger.error('Resend email delivery request failed', {
        to: options.to,
        subject: options.subject,
        error: error.message,
      });

      throw new Error(`Failed to send email: ${error.message}`);
    }

    logger.info('Email accepted by Resend', {
      to: options.to,
      subject: options.subject,
      emailId: data?.id,
    });
  }
}

export function getEmailProvider(): EmailProvider {
  if (env.EMAIL_PROVIDER === 'resend') {
    if (!env.RESEND_API_KEY) {
      throw new Error(
        'RESEND_API_KEY is required when EMAIL_PROVIDER=resend',
      );
    }

    return new ResendEmailProvider(env.RESEND_API_KEY);
  }

  return new ConsoleEmailProvider();
}