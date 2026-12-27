import { VersioningType, type INestApplication } from '@nestjs/common';

/** Puts every endpoint under /api/v1. Shared by main.ts and the e2e tests. */
export function configureApp(app: INestApplication) {
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
}
