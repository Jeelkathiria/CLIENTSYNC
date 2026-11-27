import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import {
  findUserByEmail,
  createUserWithInitialWorkspace,
} from '../repositories/userRepository.js';

export async function register({ name, email, password, workspaceName }) {
  // Check if user already exists
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    const error = new Error('An account with this email address already exists');
    error.statusCode = 409;
    throw error;
  }

  // Hash password using bcrypt with salt factor 10
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash(password, salt);

  // Create user and auto-provision initial workspace with OWNER role
  const user = await createUserWithInitialWorkspace({
    name,
    email,
    passwordHash,
    workspaceName,
  });

  // Generate JWT token
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  // Sanitize user data (never return passwordHash)
  const { passwordHash: _, ...safeUser } = user;

  const primaryWorkspace = safeUser.workspaces?.[0] || safeUser.workspaceMembers?.[0]?.workspace;

  return {
    user: safeUser,
    workspace: primaryWorkspace,
    token,
  };
}

export async function login({ email, password }) {
  const user = await findUserByEmail(email);
  if (!user) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  // Compare password hash
  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    const error = new Error('Invalid email or password');
    error.statusCode = 401;
    throw error;
  }

  // Generate JWT token
  const token = jwt.sign(
    {
      userId: user.id,
      email: user.email,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  const { passwordHash: _, ...safeUser } = user;
  const workspaces = safeUser.workspaceMembers?.map(m => m.workspace) || safeUser.workspaces || [];

  return {
    user: safeUser,
    workspaces,
    token,
  };
}
