import { HTTP_STATUS } from '../utils/constants.js';
import { errorResponse } from '../utils/responseHelper.js';

export function notFoundHandler(req, res) {
  return errorResponse(res, {
    statusCode: HTTP_STATUS.NOT_FOUND,
    message: `Resource not found: ${req.method} ${req.originalUrl}`,
    errors: [`No route found matching endpoint ${req.originalUrl}`],
  });
}
