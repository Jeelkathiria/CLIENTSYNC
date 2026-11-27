import { HTTP_STATUS } from './constants.js';

/**
 * Standard Success Response Format
 * {
 *   "success": true,
 *   "message": "Operation completed successfully",
 *   "data": { ... }
 * }
 */
export function successResponse(res, { statusCode = HTTP_STATUS.OK, message = 'Operation completed successfully', data = {} } = {}) {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
}

/**
 * Standard Error Response Format
 * {
 *   "success": false,
 *   "message": "Something went wrong",
 *   "errors": [ ... ]
 * }
 */
export function errorResponse(res, { statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, message = 'Something went wrong', errors = [] } = {}) {
  return res.status(statusCode).json({
    success: false,
    message,
    errors: Array.isArray(errors) ? errors : [errors],
  });
}
