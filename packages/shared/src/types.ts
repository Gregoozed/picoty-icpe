// ─── Enums & Literal Types ──────────────────────────────────────────

export type UserRole = 'station_manager' | 'icpe_admin' | 'super_admin';
export type AuthType = 'pinguin_sso' | 'local';
export type OperatingMode = 'standard' | '24h';
export type TestFrequency = 'weekly' | 'monthly' | 'annual';
export type TestStatus = 'pending' | 'completed_ok' | 'completed_nok' | 'overdue';
export type SyncType = 'full' | 'delta' | 'manual';
export type SyncStatus = 'success' | 'partial' | 'failed';

export type AuditAction =
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'test_completed'
  | 'test_reviewed'
  | 'document_uploaded'
  | 'document_deleted'
  | 'user_updated'
  | 'site_updated'
  | 'intervention_requested'
  | 'supply_requested'
  | 'supply_processed';

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  login_success: 'Connexion réussie',
  login_failed: 'Connexion échouée',
  logout: 'Déconnexion',
  test_completed: 'Test réalisé',
  test_reviewed: 'Test validé',
  document_uploaded: 'Document déposé',
  document_deleted: 'Document supprimé',
  user_updated: 'Utilisateur modifié',
  site_updated: 'Site modifié',
  intervention_requested: 'Demande d\'intervention',
  supply_requested: 'Demande appro',
  supply_processed: 'Appro traitée',
};

export const FUEL_PRODUCTS = ['SP95', 'SP98', 'Gazole', 'E85', 'AdBlue', 'GPL'] as const;
export type FuelProduct = typeof FUEL_PRODUCTS[number];
