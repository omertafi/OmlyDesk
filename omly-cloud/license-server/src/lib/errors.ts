/**
 * Application error types.
 *
 * Services throw `AppError` (or its subclasses) with a stable `code` and an
 * HTTP `statusCode`. The global error handler (see plugins/errorHandler.ts)
 * turns these into a consistent JSON shape:
 *   { error: { code, message, details? } }
 *
 * This keeps HTTP concerns out of the service/repository layers — they just
 * throw domain errors.
 */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly details?: unknown;

  constructor(statusCode: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Bad request', code = 'bad_request', details?: unknown) {
    super(400, code, message, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized', code = 'unauthorized') {
    super(401, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden', code = 'forbidden') {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Not found', code = 'not_found') {
    super(404, code, message);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Conflict', code = 'conflict') {
    super(409, code, message);
  }
}

/** Quota exceeded (e.g. device limit, daily minutes). */
export class QuotaExceededError extends AppError {
  constructor(message = 'Quota exceeded', code = 'quota_exceeded', details?: unknown) {
    super(409, code, message, details);
  }
}
