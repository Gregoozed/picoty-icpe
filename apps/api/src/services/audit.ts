import { AuditLog } from '../db/models/AuditLog.js';
import { logger } from '../lib/logger.js';

interface AuditEntry {
  userId?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
}

export const auditService = {
  log(entry: AuditEntry): void {
    AuditLog.create({
      userId: entry.userId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId ?? null,
      details: entry.details ?? null,
      ipAddress: entry.ipAddress ?? null,
    }).catch((err) => logger.error('Audit log failed', { error: err }));
  },
};
