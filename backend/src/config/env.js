import dotenv from 'dotenv';
dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || '5000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://clientsync_user:clientsync_secure_pass@localhost:5432/clientsync_db?schema=public',
  jwtSecret: process.env.JWT_SECRET || 'clientsync_dev_secret_key_2026',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  redis: {
    host: process.env.REDIS_HOST || '127.0.0.1',
    port: parseInt(process.env.REDIS_PORT || '6379', 10),
    password: process.env.REDIS_PASSWORD || undefined,
  },
  pythonServiceUrl: process.env.PYTHON_SERVICE_URL || 'http://127.0.0.1:8000',
  allowedOrigins: (process.env.FRONTEND_URL || 'http://localhost:3000,http://localhost:5173')
    .split(',')
    .map(o => o.trim()),
  salesforce: {
    clientId: process.env.SALESFORCE_CLIENT_ID || '3MVG9_Clientsync_Dummy_Id_2026',
    clientSecret: process.env.SALESFORCE_CLIENT_SECRET || 'clientsync_sf_secret_key_dev',
    redirectUri: process.env.SALESFORCE_REDIRECT_URI || 'http://localhost:5000/api/integrations/salesforce/callback',
    loginUrl: process.env.SALESFORCE_LOGIN_URL || 'https://login.salesforce.com',
    sandboxLoginUrl: process.env.SALESFORCE_SANDBOX_LOGIN_URL || 'https://test.salesforce.com',
    encryptionKey: process.env.SALESFORCE_ENCRYPTION_KEY || 'clientsync_aes_256_encryption_key_32bytes!',
    apiVersion: process.env.SALESFORCE_API_VERSION || 'v59.0',
  },
};
