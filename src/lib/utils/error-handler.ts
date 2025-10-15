/**
 * Error Handling Utilities
 * Modular error handling and logging
 */

export class AppError extends Error {
  constructor(
    message: string,
    public statusCode: number = 500,
    public code?: string
  ) {
    super(message)
    this.name = 'AppError'
  }
}

export class ValidationError extends AppError {
  constructor(message: string, public errors: string[] = []) {
    super(message, 400, 'VALIDATION_ERROR')
    this.name = 'ValidationError'
  }
}

export class NotFoundError extends AppError {
  constructor(resource: string) {
    super(`${resource} not found`, 404, 'NOT_FOUND')
    this.name = 'NotFoundError'
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, 401, 'UNAUTHORIZED')
    this.name = 'UnauthorizedError'
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden') {
    super(message, 403, 'FORBIDDEN')
    this.name = 'ForbiddenError'
  }
}

/**
 * Format error for API response
 */
export function formatErrorResponse(error: Error): {
  error: string
  code?: string
  details?: any
} {
  if (error instanceof AppError) {
    return {
      error: error.message,
      code: error.code,
      details: error instanceof ValidationError ? error.errors : undefined,
    }
  }

  // Don't expose internal errors in production
  if (process.env.NODE_ENV === 'production') {
    return {
      error: 'Internal server error',
      code: 'INTERNAL_ERROR',
    }
  }

  return {
    error: error.message,
    code: 'INTERNAL_ERROR',
  }
}

/**
 * Log error with context
 */
export function logError(error: Error, context?: Record<string, any>) {
  console.error('Error:', {
    name: error.name,
    message: error.message,
    stack: error.stack,
    ...context,
  })
}

/**
 * Async error handler wrapper
 */
export function asyncHandler<T>(
  fn: (...args: any[]) => Promise<T>
): (...args: any[]) => Promise<T> {
  return async (...args: any[]): Promise<T> => {
    try {
      return await fn(...args)
    } catch (error) {
      logError(error as Error, { args })
      throw error
    }
  }
}

