import { Request, Response, NextFunction } from 'express';
import rateLimit from 'express-rate-limit';

export function getClientIp(req: Request): string {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const realIp = req.headers['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) return realIp.trim();
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    const first = xff.split(',')[0]?.trim();
    if (first) return first;
  }
  return req.ip || 'unknown';
}

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3000,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => getClientIp(req),
  skip: (req) =>
    req.path.startsWith('/v1/auth') ||
    (req.method === 'GET' &&
      (req.path === '/v1/ads' ||
        req.path === '/v1/adsterra-ads' ||
        req.path === '/v1/poster' ||
        req.path === '/v1/syllabus' ||
        req.path.startsWith('/v1/dashboard') ||
        req.path.startsWith('/v1/learn') ||
        req.path.startsWith('/v1/mock-exam') ||
        req.path.startsWith('/v1/part-b') ||
        req.path.startsWith('/v1/rankings') ||
        req.path.startsWith('/v1/blogs') ||
        req.path.startsWith('/v1/pages'))),
  message: { error: 'Too many requests, please try again shortly.' },
});

const DANGEROUS_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const PASSWORD_KEYS = new Set(['password', 'currentPassword', 'newPassword', 'passwordHash']);

function sanitizeStringValue(value: string): string {
  return value
    .replace(/\0/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<(?:iframe|object|embed|svg|img|link|meta|style)\b[^>]*>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/data\s*:\s*text\/html/gi, '')
    .replace(/on\w+\s*=/gi, '');
}

function sanitizeValue(val: unknown, depth = 0): unknown {
  if (depth > 12) return val;
  if (typeof val === 'string') return sanitizeStringValue(val);
  if (Array.isArray(val)) return val.map((item) => sanitizeValue(item, depth + 1));
  if (val && typeof val === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (DANGEROUS_KEYS.has(k)) continue;
      if (PASSWORD_KEYS.has(k) && typeof v === 'string') {
        clean[k] = v.replace(/\0/g, '');
      } else {
        clean[k] = sanitizeValue(v, depth + 1);
      }
    }
    return clean;
  }
  return val;
}

export function sanitizeRequestInputs(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeValue(req.query) as Request['query'];
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeValue(req.params) as Request['params'];
  }
  next();
}

export function enforceSameOriginForMutations(allowedOrigins: string[]) {
  const mutatingMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!mutatingMethods.has(req.method.toUpperCase())) {
      next();
      return;
    }
    const origin = req.headers.origin;
    if (origin && !allowedOrigins.includes(origin)) {
      res.status(403).json({ error: 'Blocked by CSRF origin policy.' });
      return;
    }
    next();
  };
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  console.error('[API Error]', err.message);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
}
