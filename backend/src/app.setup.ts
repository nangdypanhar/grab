import {
  StandardSchemaValidationPipe,
  BadRequestException,
  VersioningType,
} from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { ErrorFilter } from './common/errors.js';
import { guardRequests, SESSION_COOKIE } from './common/http.js';
import { APP_CONFIG, type AppConfig } from './config/config.js';

/** The HTTP boundary. The server and the tests share it, so they behave the same. */
export function configureApp(app: NestExpressApplication) {
  const config = app.get<AppConfig>(APP_CONFIG);
  app.set('trust proxy', config.trustProxy || false);
  app.disable('x-powered-by');
  app.use(guardRequests(config));
  // Every controller names its version: { path: 'session', version: '1' } is /api/v1/session
  app.setGlobalPrefix('api');
  app.enableVersioning({ type: VersioningType.URI });
  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => {
        const [first] = issues;
        const field = first?.path
          ?.map((part) => (typeof part === 'object' ? part.key : part))
          .join('.');
        return new BadRequestException(
          `Check the ${field || 'form'} and try again: ${first?.message}`,
        );
      },
    }),
  );
  app.useGlobalFilters(new ErrorFilter());
  if (!config.production) {
    const document = () =>
      SwaggerModule.createDocument(
        app,
        new DocumentBuilder()
          .setTitle('Grab Partnership API')
          .setVersion('0.1.0')
          .addCookieAuth(SESSION_COOKIE)
          .addGlobalResponse({
            status: 'default',
            description: 'Any failure',
            schema: {
              type: 'object',
              properties: { message: { type: 'string' } },
              required: ['message'],
              example: { message: 'Not found' },
            },
          })
          .build(),
      );
    SwaggerModule.setup('api/v1/docs', app, document, {
      jsonDocumentUrl: 'api/v1/openapi.json',
      ui: false,
      raw: ['json'],
    });
  }
  app.enableShutdownHooks();
  return app;
}
