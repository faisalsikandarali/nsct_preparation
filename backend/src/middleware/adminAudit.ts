import crypto from 'crypto';
import { NextFunction, Request, Response } from 'express';
import { getClientIp } from './index';

export interface AdminAuditEntry {
  id: string;
  actorId: string;
  actorEmail: string;
  method: string;
  path: string;
  statusCode: number;
  ip: string;
  createdAt: string;
}

const MAX_AUDIT_ENTRIES = 500;
const auditRingBuffer: AdminAuditEntry[] = [];
const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export function auditAdminActions(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!MUTATING_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  const startedAt = new Date().toISOString();
  const actorId = req.authUser?.id || 'unknown';
  const actorEmail = req.authUser?.email || 'unknown';
  const ip = getClientIp(req);
  const path = req.originalUrl || req.path;
  const method = req.method.toUpperCase();

  res.on('finish', () => {
    const entry: AdminAuditEntry = {
      id: `aud-${crypto.randomUUID().slice(0, 10)}`,
      actorId,
      actorEmail,
      method,
      path,
      statusCode: res.statusCode,
      ip,
      createdAt: startedAt,
    };
    auditRingBuffer.unshift(entry);
    if (auditRingBuffer.length > MAX_AUDIT_ENTRIES) {
      auditRingBuffer.length = MAX_AUDIT_ENTRIES;
    }
    console.log(
      `[ADMIN_AUDIT] ${entry.createdAt} actor=${entry.actorEmail} (${entry.actorId}) ${entry.method} ${entry.path} status=${entry.statusCode} ip=${entry.ip}`
    );
  });

  next();
}

export function getAdminAuditLogs(_req: Request, res: Response): void {
  res.json({ logs: auditRingBuffer.slice(0, 100) });
}
