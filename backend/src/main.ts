import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DataSource } from 'typeorm';
import { AppModule, ObserveInstrument } from './app.module.js';
import { configureApp } from './app.setup.js';
import { APP_CONFIG, type AppConfig } from './config/config.js';
import { setupSwagger } from './swagger.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    instrument: ObserveInstrument,
  });
  configureApp(app);
  setupSwagger(app);
  await app.listen(app.get<AppConfig>(APP_CONFIG).port);
  // Host and database only: which one this process is writing to
  const { url, host } = app.get(DataSource).options as {
    url?: string;
    host?: string;
  };
  const target = new URL(url ?? `postgres://${host}/`);
  new Logger('Database').log(`${target.host}${target.pathname}`);
}
await bootstrap();
