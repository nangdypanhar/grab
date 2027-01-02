import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SESSION_COOKIE } from './common/http.js';

/** Interactive API docs on /docs, the raw OpenAPI file on /docs-json. */
export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Grab Partnership API')
    .setDescription(
      'Call POST /api/v1/session first: the browser keeps the session cookie for the locked endpoints.',
    )
    .setVersion('1.0')
    .addCookieAuth(SESSION_COOKIE)
    .build();
  SwaggerModule.setup(
    'docs',
    app,
    () => SwaggerModule.createDocument(app, config),
  );
}
