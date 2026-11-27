import { HTTP_STATUS } from '../utils/constants.js';
import { errorResponse } from '../utils/responseHelper.js';

export function validateRequest(schema) {
  return async (req, res, next) => {
    try {
      const parsed = await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });

      // Assign parsed/sanitized values
      if (parsed.body) req.body = parsed.body;
      if (parsed.query) req.query = parsed.query;
      if (parsed.params) req.params = parsed.params;

      next();
    } catch (err) {
      if (err.errors) {
        const validationErrors = err.errors.map(e => ({
          field: e.path.slice(1).join('.'),
          message: e.message,
        }));
        return errorResponse(res, {
          statusCode: HTTP_STATUS.BAD_REQUEST,
          message: 'Validation failed for request data',
          errors: validationErrors,
        });
      }
      next(err);
    }
  };
}
