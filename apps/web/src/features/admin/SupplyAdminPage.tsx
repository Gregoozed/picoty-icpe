import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Pagination } from '../../components/ui/Pagination';
import { Package, Check, Loader2 } from 'lucide-react';

interface SupplyRequest {
  id: string;
  product: string;
  quantity: number;
  requestedDate: string;
  status: 'pending' | 'processed';
  notes: string | null;
  createdAt: string;
  processedAt: string | null;
  site: { id: string; name: string };
  user: { id: string; name: string; email: string };
}

const LIMIT = 30;

const STATUS_LABELS: Record<string, { label: string; class: string }> = {
  pending: { label: 'Non traitée', class: 'bg-status-pending/10 text-status-pending' },
  processed: { label: 'Traitée', class: 'bg-status-ok/10 text-status-ok' },
};

export function SupplyAdminPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'' | 'pending' | 'processed'>('');

  const queryParams = new URLSearchParams();
  queryParams.set('page', String(page));
  queryParams.set('limit', String(LIMIT));
  if (statusFilter) queryParams.set('status', statusFilter);

  const { data, isLoading } = useQuery({
    queryKey: ['admin-supplies', page, statusFilter],
    queryFn: () => api.get<{ requests: SupplyRequest[]; total: number }>(`/supplies?${queryParams}`).then((r) => r.data),
  });

  const requests = data?.requests ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);

  const markProcessed = useMutation({
    mutationFn: (id: string) => api.patch(`/supplies/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-supplies'] });
    },
  });

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="w-6 h-6 text-white/60" />
          <div>
            <h1 className="text-xl font-bold text-foreground">Demandes d&apos;approvisionnement</h1>
            <p className="text-sm text-white/40">{total} demande{total !== 1 ? 's' : ''}</p>
          </div>
        </div>
        <div className="flex gap-2">
          {(['', 'pending', 'processed'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => { setStatusFilter(s); setPage(1); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                statusFilter === s
                  ? 'bg-picoty-red text-white'
                  : 'bg-white/5 text-white/50 hover:text-white'
              }`}
            >
              {s === '' ? 'Toutes' : s === 'pending' ? 'Non traitées' : 'Traitées'}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-surface-card rounded-xl overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16">
            <div className="w-6 h-6 border-2 border-picoty-red border-t-transparent rounded-full animate-spin" />
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-16 text-white/40">
            Aucune demande
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-white/40 text-xs uppercase tracking-wider">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Demandeur</th>
                    <th className="px-4 py-3 font-medium">Station</th>
                    <th className="px-4 py-3 font-medium">Produit</th>
                    <th className="px-4 py-3 font-medium text-right">Quantité</th>
                    <th className="px-4 py-3 font-medium">Livraison</th>
                    <th className="px-4 py-3 font-medium">Statut</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {requests.map((r) => {
                    const info = STATUS_LABELS[r.status] ?? { label: r.status, class: 'bg-white/5 text-white/60' };
                    return (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 text-white/60 whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-4 py-3 text-foreground">{r.user.name}</td>
                        <td className="px-4 py-3 text-white/60">{r.site.name}</td>
                        <td className="px-4 py-3 text-foreground font-medium">{r.product}</td>
                        <td className="px-4 py-3 text-foreground text-right tabular-nums">
                          {r.quantity.toLocaleString('fr-FR')} L
                        </td>
                        <td className="px-4 py-3 text-white/60">
                          {new Date(r.requestedDate + 'T00:00:00').toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium ${info.class}`}>
                            {info.label}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {r.status === 'pending' && (
                            <button
                              type="button"
                              onClick={() => markProcessed.mutate(r.id)}
                              disabled={markProcessed.isPending}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-status-ok/10 text-status-ok text-xs font-medium hover:bg-status-ok/20 transition-colors disabled:opacity-50"
                            >
                              {markProcessed.isPending ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Check className="w-3.5 h-3.5" />
                              )}
                              Traitée
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="md:hidden divide-y divide-white/5">
              {requests.map((r) => {
                const info = STATUS_LABELS[r.status] ?? { label: r.status, class: 'bg-white/5 text-white/60' };
                return (
                  <div key={r.id} className="px-4 py-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">{r.product} — {r.quantity.toLocaleString('fr-FR')} L</span>
                      <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium ${info.class}`}>
                        {info.label}
                      </span>
                    </div>
                    <div className="text-xs text-white/50">
                      {r.user.name} · {r.site.name}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-white/40">
                        Livraison : {new Date(r.requestedDate + 'T00:00:00').toLocaleDateString('fr-FR')}
                      </span>
                      {r.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => markProcessed.mutate(r.id)}
                          disabled={markProcessed.isPending}
                          className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-status-ok/10 text-status-ok text-xs font-medium hover:bg-status-ok/20 transition-colors disabled:opacity-50"
                        >
                          <Check className="w-3 h-3" />
                          Traitée
                        </button>
                      )}
                    </div>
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
