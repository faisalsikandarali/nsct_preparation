import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';
import {
  AUTH_COOKIE_NAME,
  AccessTokenPayload,
  UserRole,
  verifyAccessToken,
} from '../utils/security';
import { PublicUser, toPublicUser } from '../models/userStore';
import { findUserById } from '../repositories/nsctRepository';

declare global {
  namespace Express {
    interface Request {
      authUser?: PublicUser;
      tokenPayload?: AccessTokenPayload;
    }
  }
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }

  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.trim()) {
    return cookieToken.trim();
  }

  return null;
}

export async function authenticate(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await findUserById(payload.sub);
    if (!user) {
      res.status(401).json({ error: 'Account no longer exists or session is invalid.' });
      return;
    }

    req.authUser = toPublicUser(user);
    req.tokenPayload = payload;
    next();
  } catch (err) {
    if (err instanceof Error && err.message.includes('ECONNREFUSED')) {
      res.status(503).json({ error: 'MySQL database is offline.' });
      return;
    }
    res.status(401).json({ error: 'Invalid or expired session token. Please log in again.' });
  }
}

export async function optionalAuthenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }

  try {
    const payload = verifyAccessToken(token);
    const user = await findUserById(payload.sub);
    if (user) {
      req.authUser = toPublicUser(user);
      req.tokenPayload = payload;
    }
  } catch {
    // Ignore invalid token on optional-auth routes
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    if (!allowedRoles.includes(req.authUser.role)) {
      res.status(403).json({
        error: 'Forbidden: you do not have permission to access this resource.',
      });
      return;
    }
    next();
  };
}

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 40 : 200,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait 15 minutes and try again.' },
});
