import { HTTP_STATUS } from '../utils/constants.js';
import { errorResponse } from '../utils/responseHelper.js';
import { logger } from '../utils/logger.js';

export function errorHandler(err, req, res, next) {
  logger.error(`[${req.method}] ${req.originalUrl} - Error: ${err.message}`, err.stack);

  // Handle SyntaxError (e.g. invalid JSON payload)
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return errorResponse(res, {
      statusCode: HTTP_STATUS.BAD_REQUEST,
      message: 'Malformed JSON payload in request',
      errors: [err.message],
    });
  }

  // Handle Prisma unique constraint violations (P2002)
  if (err.code === 'P2002') {
    const target = err.meta?.target ? `Duplicate field value for ${err.meta.target}` : 'Record already exists';
    return errorResponse(res, {
      statusCode: HTTP_STATUS.CONFLICT,
      message: target,
      errors: [target],
    });
  }

  // Handle Prisma not found errors (P2025)
  if (err.code === 'P2025') {
    return errorResponse(res, {
      statusCode: HTTP_STATUS.NOT_FOUND,
      message: 'Requested record was not found',
      errors: [err.message],
    });
  }

  // Custom status code if provided on Error instance
  const statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message = err.message || 'An unexpected internal server error occurred';

  return errorResponse(res, {
    statusCode,
    message,
    errors: process.env.NODE_ENV === 'development' ? [err.message, err.stack] : [message],
  });
}
