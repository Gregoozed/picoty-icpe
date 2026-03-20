// ─── Enums & Literal Types ──────────────────────────────────────────

export type UserRole = 'station_manager' | 'icpe_admin' | 'super_admin';
export type AuthType = 'pinguin_sso' | 'local';
export type OperatingMode = 'standard' | '24h';
export type TestFrequency = 'weekly' | 'monthly' | 'annual';
export type TestStatus = 'pending' | 'completed_ok' | 'completed_nok' | 'overdue';
export type SyncType = 'full' | 'delta' | 'manual';
export type SyncStatus = 'success' | 'partial' | 'failed';
