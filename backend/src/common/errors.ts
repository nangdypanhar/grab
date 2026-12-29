import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

const FALLBACK = 'The server could not complete this. Try again';

/** Every failure is a plain { "message": "..." } body that the frontend can show. */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  private readonly logger = new Logger('Errors');

  catch(error: unknown, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const { status, message } = this.describe(error);
    if (response.headersSent) return response.end();
    response.status(status).json({ message });
  }

  private describe(error: unknown) {
    if (error instanceof HttpException) {
      const status = error.getStatus();
      const body = error.getResponse();
      const raw =
        typeof body === 'string'
          ? body
          : (body as { message?: string | string[] }).message;
      const message = Array.isArray(raw) ? raw.join('. ') : raw;
      if (status === 404 && (!message || message.startsWith('Cannot ')))
        return { status, message: 'Not found' };
      return { status, message: message || FALLBACK };
    }
    const { type, status: httpStatus } = error as {
      type?: string;
      status?: number;
    };
    if (type === 'entity.too.large')
      return { status: 413, message: 'This request is too large' };
    if (type && httpStatus && httpStatus < 500)
      return { status: httpStatus, message: 'This request could not be read' };
    this.log(error);
    return { status: 500, message: FALLBACK };
  }

  /* Database messages can quote stored values, so only the class, code and places are written */
  private log(error: unknown) {
    const { name, code, constraint, stack } = error as Record<string, string>;
    const places = stack
      ?.split('\n')
      .filter((line) => line.trimStart().startsWith('at '))
      .join('\n');
    this.logger.error(
      [name, code, constraint].filter(Boolean).join(' '),
      places,
    );
  }
}
