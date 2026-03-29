// ─── Enums & Literal Types ──────────────────────────────────────────

export type UserRole = 'station_manager' | 'icpe_admin' | 'super_admin';
export type AuthType = 'pinguin_sso' | 'local';
export type OperatingMode = 'standard' | '24h';
export type TestFrequency = 'weekly' | 'monthly' | 'annual';
export type TestStatus = 'pending' | 'completed_ok' | 'completed_nok' | 'overdue';
export type SyncType = 'full' | 'delta' | 'manual';
export type SyncStatus = 'success' | 'partial' | 'failed';

export type AuditAction =
  | 'test_completed'
  | 'test_reviewed'
  | 'document_uploaded'
  | 'document_deleted'
  | 'user_updated'
  | 'site_updated'
  | 'intervention_requested';

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  test_completed: 'Test réalisé',
  test_reviewed: 'Test validé',
  document_uploaded: 'Document déposé',
  document_deleted: 'Document supprimé',
  user_updated: 'Utilisateur modifié',
  site_updated: 'Site modifié',
  intervention_requested: 'Demande d\'intervention',
};
