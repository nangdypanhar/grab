import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Logger } from '@nestjs/common';
import type { AppConfig } from '../config/config.js';

export interface Mail {
  to: string;
  subject: string;
  text: string;
}

export abstract class Mailer {
  abstract send(mail: Mail): Promise<void>;
}

/** Development inbox: one JSON file per mail. Nothing leaves the machine. */
export class OutboxMailer extends Mailer {
  constructor(private readonly directory: string) {
    super();
  }

  async send(mail: Mail) {
    await mkdir(this.directory, { recursive: true });
    await writeFile(
      join(this.directory, `${Date.now()}-${randomUUID()}.json`),
      JSON.stringify(mail, null, 2),
    );
  }
}

/** Production until a mail provider is chosen. It says so and keeps the link out of the log. */
export class UnconfiguredMailer extends Mailer {
  send() {
    new Logger('Mail').warn('No mail provider is configured: nothing was sent');
    return Promise.resolve();
  }
}

export const mailerFor = (config: AppConfig): Mailer =>
  config.mailOutbox
    ? new OutboxMailer(config.mailOutbox)
    : new UnconfiguredMailer();
