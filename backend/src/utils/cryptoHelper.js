import crypto from 'crypto';
import { config } from '../config/env.js';

// Derive 32-byte key from encryption secret
const rawSecret = config.salesforce?.encryptionKey || config.jwtSecret || 'clientsync_dev_secret_key_32bytes_fallback!';
const ENCRYPTION_KEY = crypto.createHash('sha256').update(String(rawSecret)).digest();
const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM

/**
 * Encrypts a sensitive string (such as an OAuth access token or refresh token)
 * using AES-256-GCM authenticated encryption.
 * Format: ivHex:authTagHex:cipherHex
 */
export function encryptToken(text) {
  if (!text) return null;
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  
  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted}`;
}

/**
 * Decrypts a token encrypted with encryptToken.
 * Validates integrity via GCM authentication tag.
 */
export function decryptToken(encryptedString) {
  if (!encryptedString) return null;
  const parts = String(encryptedString).split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted token format');
  }

  const [ivHex, authTagHex, cipherHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, ENCRYPTION_KEY, iv);
  decipher.setAuthTag(authTag);

  let decrypted = decipher.update(cipherHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
}

/**
 * Generates a signed, tamper-proof state value for Salesforce OAuth authorization URL.
 * State expiration is enforced (10 minutes).
 */
export function generateOAuthState({ workspaceId, userId, environment = 'production' }) {
  const nonce = crypto.randomBytes(16).toString('hex');
  const timestamp = Date.now();
  const payload = JSON.stringify({
    workspaceId,
    userId,
    environment,
    nonce,
    timestamp,
  });

  const hmac = crypto.createHmac('sha256', ENCRYPTION_KEY);
  hmac.update(payload);
  const signature = hmac.digest('hex');

  const encodedPayload = Buffer.from(payload).toString('base64url');
  return `${encodedPayload}.${signature}`;
}

/**
 * Validates an OAuth state received in the callback.
 * Checks HMAC signature and verifies that state has not expired.
 */
export function verifyOAuthState(stateString, maxAgeMs = 10 * 60 * 1000) {
  if (!stateString || typeof stateString !== 'string') {
    throw new Error('Missing OAuth state parameter');
  }

  const parts = stateString.split('.');
  if (parts.length !== 2) {
    throw new Error('Malformed OAuth state format');
  }

  const [encodedPayload, signature] = parts;
  const payloadStr = Buffer.from(encodedPayload, 'base64url').toString('utf8');

  // Verify HMAC signature
  const hmac = crypto.createHmac('sha256', ENCRYPTION_KEY);
  hmac.update(payloadStr);
  const expectedSig = hmac.digest('hex');

  const sigBuffer = Buffer.from(signature, 'hex');
  const expectedBuffer = Buffer.from(expectedSig, 'hex');

  if (sigBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(sigBuffer, expectedBuffer)) {
    throw new Error('Invalid OAuth state signature — potential CSRF detected');
  }

  const payload = JSON.parse(payloadStr);
  if (Date.now() - payload.timestamp > maxAgeMs) {
    throw new Error('OAuth state expired. Please initiate connection again.');
  }

  return payload;
}

/**
 * Generates an RFC 7636 PKCE code_verifier and code_challenge (S256).
 */
export function generatePKCE() {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  return { codeVerifier, codeChallenge };
}
