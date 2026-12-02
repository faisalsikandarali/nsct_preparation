import crypto from 'crypto';
import jwt, { JwtPayload } from 'jsonwebtoken';
import { CookieOptions } from 'express';

export type UserRole = 'student' | 'admin';

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  role: UserRole;
  jti: string;
}

const TOKEN_ISSUER = 'nsctpreparation-api';
const TOKEN_AUDIENCE = 'nsctpreparation-web';
const TOKEN_TTL_SECONDS = 2 * 60 * 60; // 2 hours
export const AUTH_COOKIE_NAME = 'nsctprep_session';

// Never fall back to a predictable hardcoded secret.
const EPHEMERAL_DEV_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  if (process.env.NODE_ENV === 'production') {
    if (!configured || configured.length < 32) {
      throw new Error('JWT_SECRET must be set to at least 32 characters in production.');
    }
    return configured;
  }
  return configured && configured.length >= 16 ? configured : EPHEMERAL_DEV_SECRET;
}

// Track revoked JTIs until their natural expiry
const revokedTokens = new Map<string, number>();

export function revokeToken(jti: string, expSeconds?: number): void {
  const expiresAt = expSeconds ? expSeconds * 1000 : Date.now() + TOKEN_TTL_SECONDS * 1000;
  revokedTokens.set(jti, expiresAt);
  // Prune expired entries opportunistically
  const now = Date.now();
  for (const [key, exp] of revokedTokens.entries()) {
    if (exp <= now) revokedTokens.delete(key);
  }
}

export function isTokenRevoked(jti: string): boolean {
  const exp = revokedTokens.get(jti);
  if (!exp) return false;
  if (exp <= Date.now()) {
    revokedTokens.delete(jti);
    return false;
  }
  return true;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  return `${salt}:${derived.toString('hex')}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexKey] = parts;
  if (!salt || !hexKey) return false;

  const expected = Buffer.from(hexKey, 'hex');
  const actual = crypto.scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1 });
  if (expected.length !== actual.length) return false;
  return crypto.timingSafeEqual(expected, actual);
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email) && email.length <= 254;
}

export function validatePasswordStrength(password: string): string | null {
  if (password.length < 8) {
    return 'Password must be at least 8 characters long.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one uppercase letter, one lowercase letter, and one digit.';
  }
  return null;
}

export function signAccessToken(user: {
  id: string;
  email: string;
  role: UserRole;
}): { token: string; jti: string } {
  const jti = crypto.randomUUID();
  const token = jwt.sign(
    {
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      subject: user.id,
      issuer: TOKEN_ISSUER,
      audience: TOKEN_AUDIENCE,
      expiresIn: TOKEN_TTL_SECONDS,
      jwtid: jti,
    }
  );
  return { token, jti };
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  const decoded = jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    issuer: TOKEN_ISSUER,
    audience: TOKEN_AUDIENCE,
  });

  if (
    typeof decoded !== 'object' ||
    decoded === null ||
    typeof decoded.sub !== 'string' ||
    typeof decoded.jti !== 'string' ||
    typeof decoded.email !== 'string' ||
    (decoded.role !== 'student' && decoded.role !== 'admin')
  ) {
    throw new Error('Malformed token payload');
  }

  if (isTokenRevoked(decoded.jti)) {
    throw new Error('Token has been revoked');
  }

  return decoded as AccessTokenPayload;
}

export function getAuthCookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: TOKEN_TTL_SECONDS * 1000,
  };
}
