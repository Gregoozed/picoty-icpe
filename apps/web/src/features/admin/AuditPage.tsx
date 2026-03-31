import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { Pagination } from '../../components/ui/Pagination';
import { Shield, Filter, X, Download, ExternalLink } from 'lucide-react';
import { AUDIT_ACTION_LABELS, type AuditAction } from '@picoty-icpe/shared';

interface AuditLog {
  id: string;
  userId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
  user?: { id: string; name: string; email: string };
}

interface UserOption {
  id: string;
  name: string;
  email: string;
}

const LIMIT = 50;

const ACTION_OPTIONS = Object.entries(AUDIT_ACTION_LABELS).map(([value, label]) => ({
  value,
  label,
}));

function getEntityLink(entityType: string, entityId: string | null): string | null {
  if (!entityId) return null;
  switch (entityType) {
    case 'TestAssignment':
      return `/history?testId=${entityId}`;
    case 'Document':
      return '/documents';
    case 'User':
      return '/admin/users';
    case 'Site':
      return `/sites/${entityId}`;
    default:
      return null;
  }
}

export function AuditPage() {
  const [page, setPage] = useState(1);
  const [filterAction, setFilterAction] = useState('');
  const [filterFrom, setFilterFrom] = useState('');
  const [filterTo, setFilterTo] = useState('');
  const [filterUserId, setFilterUserId] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Fetch users for filter dropdown
  const { data: usersData } = useQuery({
    queryKey: ['users-list'],
    queryFn: () => api.get<{ users: UserOption[] }>('/users').then((r) => r.data),
    staleTime: 60_000,
  });
  const users: UserOption[] = (usersData?.users ?? []) as UserOption[];

  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', String(LIMIT));
  if (filterAction) queryParams.set('action', filterAction);
  if (filterUserId) queryParams.set('userId', filterUserId);
  if (filterFrom) queryParams.set('from', new Date(filterFrom).toISOString());
  if (filterTo) queryParams.set('to', new Date(filterTo + 'T23:59:59').toISOString());

  const { data, isLoading } = useQuery({
    queryKey: ['audit-logs', page, filterAction, filterUserId, filterFrom, filterTo],
    queryFn: () => api.get<{ logs: AuditLog[]; total: number }>(`/audit?${queryParams}`).then((r) => r.data),
  });

  const logs = data?.logs ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const hasFilters = filterAction || filterFrom || filterTo || filterUserId;

  const clearFilters = () => {
    setFilterAction('');
    setFilterFrom('');
    setFilterTo('');
    setFilterUserId('');
    setPage(1);
  };

  const handleExportCsv = () => {
    const params = new URLSearchParams();
    if (filterAction) params.set('action', filterAction);
    if (filterUserId) params.set('userId', filterUserId);
    if (filterFrom) params.set('from', new Date(filterFrom).toISOString());
    if (filterTo) params.set('to', new Date(filterTo + 'T23:59:59').toISOString());
    window.open(`/api/v1/audit/export?${params}`, '_blank');
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' ' +
      d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-white/60" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Journal d&apos;audit</h1>
            <p className="text-sm text-white/40">{total} entrée{total !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm bg-white/5 text-white/60 hover:text-white transition-colors"
            title="Exporter en CSV"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">CSV</span>
          </button>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
              hasFilters ? 'bg-picoty-red/20 text-picoty-red' : 'bg-white/5 text-white/60 hover:text-white'
            }`}
          >
            <Filter className="w-4 h-4" />
            Filtres
            {hasFilters && (
              <button
                onClick={(e) => { e.stopPropagation(); clearFilters(); }}
                className="ml-1 p-0.5 rounded hover:bg-white/10"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </button>
        </div>
      </div>

      {/* Filters */}
      {showFilters && (
        <div className="bg-surface-card rounded-xl p-4 flex flex-wrap gap-4">
          <div className="flex flex-col gap-1">
            <label className="text-xs text-white/40">Action</label>
            <select
              value={filterAction}
              onChange={(e) => { setFilterAction(e.target.value); setPage(1); }}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground min-w-[180px]"
            >
              <option value="">Toutes</option>
              {ACTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-white/40">Utilisateur</label>
            <select
              value={filterUserId}
              onChange={(e) => { setFilterUserId(e.target.value); setPage(1); }}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground min-w-[180px]"
            >
              <option value="">Tous</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-white/40">Du</label>
            <input
              type="date"
              value={filterFrom}
              onChange={(e) => { setFilterFrom(e.target.value); setPage(1); }}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-xs text-white/40">Au</label>
            <input
              type="date"
              value={filterTo}
              onChange={(e) => { setFilterTo(e.target.value); setPage(1); }}
              className="bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-foreground"
            />
          </div>
        </div>
      )}

      {/* Table */}
      <div className="bg-surface-card rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-picoty-red border-t-transparent rounded-full animate-spin" />
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-16 text-white/40">
            {hasFilters ? 'Aucun résultat pour ces filtres' : 'Aucune entrée dans le journal'}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-white/40 text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Utilisateur</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                    <th className="px-4 py-3 font-medium">Entité</th>
                    <th className="px-4 py-3 font-medium">Détails</th>
                    <th className="px-4 py-3 font-medium">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {logs.map((log) => {
                    const entityLink = getEntityLink(log.entityType, log.entityId);
                    return (
                      <tr key={log.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 text-white/60 whitespace-nowrap">{formatDate(log.createdAt)}</td>
                        <td className="px-4 py-3 text-foreground">{log.user?.name ?? '—'}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex px-2 py-0.5 rounded-md bg-white/5 text-xs font-medium text-white/80">
                            {AUDIT_ACTION_LABELS[log.action as AuditAction] ?? log.action}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-white/60">
                          {entityLink ? (
                            <Link to={entityLink} className="inline-flex items-center gap-1 text-picoty-red hover:underline">
                              {log.entityType}
                              <ExternalLink className="w-3 h-3" />
                            </Link>
                          ) : (
                            log.entityType
                          )}
                        </td>
                        <td className="px-4 py-3 text-white/40 text-xs max-w-[200px] truncate">
                          {log.details ? formatDetails(log.details) : '—'}
                        </td>
                        <td className="px-4 py-3 text-white/30 text-xs font-mono">{log.ipAddress ?? '—'}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-white/5">
              {logs.map((log) => {
                const entityLink = getEntityLink(log.entityType, log.entityId);
                return (
                  <div key={log.id} className="px-4 py-3 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex px-2 py-0.5 rounded-md bg-white/5 text-xs font-medium text-white/80">
                        {AUDIT_ACTION_LABELS[log.action as AuditAction] ?? log.action}
                      </span>
                      <span className="text-xs text-white/40">{formatDate(log.createdAt)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-foreground">{log.user?.name ?? '—'}</p>
                      {entityLink && (
                        <Link to={entityLink} className="text-xs text-picoty-red hover:underline flex items-center gap-1">
                          {log.entityType} <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                    {log.details && (
                      <p className="text-xs text-white/40 truncate">{formatDetails(log.details)}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <Pagination page={page} total={totalPages} onChange={setPage} />
    </div>
  );
}

function formatDetails(details: Record<string, unknown>): string {
  return Object.entries(details)
    .filter(([, v]) => v != null && v !== '')
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
}
