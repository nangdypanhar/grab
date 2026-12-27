/* message is written for the person on the screen */
export class AppError extends Error {
  constructor(code, message, { retryable = false } = {}) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.retryable = retryable;
  }
}

export const messageOf = (error) =>
  error instanceof AppError ? error.message : 'Something went wrong. Try again';
