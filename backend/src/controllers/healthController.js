import { getHealthStatus } from '../services/healthService.js';
import { successResponse } from '../utils/responseHelper.js';
import { HTTP_STATUS } from '../utils/constants.js';

export async function handleHealth(req, res, next) {
  try {
    const statusData = await getHealthStatus();
    return successResponse(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'ClientSync API health check completed',
      data: statusData,
    });
  } catch (error) {
    next(error);
  }
}
