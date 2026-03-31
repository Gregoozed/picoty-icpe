import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../lib/api';
import { SiteCombobox } from '@/components/ui/SiteCombobox';
import { FUEL_PRODUCTS } from '@picoty-icpe/shared';
import {
  Fuel,
  Loader2,
  CheckCircle2,
  Send,
  Package,
} from 'lucide-react';

interface SupplyRequest {
  id: string;
  product: string;
  quantity: number;
  requestedDate: string;
  status: 'pending' | 'processed';
  notes: string | null;
  createdAt: string;
  site: { id: string; name: string };
  user: { id: string; name: string };
}

const STATUS_LABELS: Record<string, { label: string; class: string }> = {
  pending: { label: 'Non traitée', class: 'bg-status-pending/10 text-status-pending' },
  processed: { label: 'Traitée', class: 'bg-status-ok/10 text-status-ok' },
};

export function SupplyRequestPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const sites = user?.sites ?? [];
  const defaultSiteId = sites.length === 1 ? sites[0].id : '';

  // Form state
  const [siteId, setSiteId] = useState(defaultSiteId);
  const [product, setProduct] = useState('');
  const [quantity, setQuantity] = useState('');
  const [requestedDate, setRequestedDate] = useState('');
  const [notes, setNotes] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // List state
  const [statusFilter, setStatusFilter] = useState<'' | 'pending' | 'processed'>('');
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['supply-requests', page, statusFilter],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (statusFilter) params.set('status', statusFilter);
      return api.get<{ requests: SupplyRequest[]; total: number }>(`/supplies?${params}`).then((r) => r.data);
    },
  });

  const requests = data?.requests ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / 20);

  const isValid = siteId && product && Number(quantity) > 0 && requestedDate;

  const today = new Date().toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || sending) return;

    setSending(true);
    setError(null);

    try {
      await api.post('/supplies', {
        siteId,
        product,
        quantity: Number(quantity),
        requestedDate,
        notes: notes.trim() || undefined,
      });
      setSent(true);
      queryClient.invalidateQueries({ queryKey: ['supply-requests'] });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        .response?.data?.error?.message ?? "Erreur lors de l'envoi";
      setError(message);
    } finally {
      setSending(false);
    }
  };

  const handleReset = () => {
    setSiteId(defaultSiteId);
    setProduct('');
    setQuantity('');
    setRequestedDate('');
    setNotes('');
    setSent(false);
    setError(null);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* ─── Form ─────────────────────────────────────────── */}
      {sent ? (
        <div className="py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-status-ok/10 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8 text-status-ok" />
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Demande envoyée</h2>
          <p className="text-sm text-white/50 mb-8 max-w-sm mx-auto">
            Votre demande d&apos;approvisionnement a été enregistrée.
          </p>
          <button
            type="button"
            onClick={handleReset}
            className="px-5 py-2.5 rounded-xl bg-picoty-red text-white text-sm font-medium hover:bg-picoty-red/90 transition-colors"
          >
            Nouvelle demande
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Fuel className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Demande d&apos;approvisionnement</h1>
              <p className="text-sm text-white/40">Commander du carburant pour votre station</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="bg-status-nok/10 border border-status-nok/20 text-status-nok text-sm p-3 rounded-xl flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-status-nok shrink-0" />
                {error}
              </div>
            )}

            {/* Site */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-white/50">Station *</label>
              <SiteCombobox
                sites={sites}
                value={siteId}
                onChange={setSiteId}
                placeholder="Sélectionner la station"
              />
            </div>

            {/* Product */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-white/50">Produit *</label>
              <select
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
              >
                <option value="">Sélectionner un produit</option>
                {FUEL_PRODUCTS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>

            {/* Quantity */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-white/50">Quantité (litres) *</label>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Ex: 20000"
                min="1"
                max="999999"
                className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
              />
            </div>

            {/* Requested date */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-white/50">Date de livraison souhaitée *</label>
              <input
                type="date"
                value={requestedDate}
                min={today}
                onChange={(e) => setRequestedDate(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
              />
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-white/50">Commentaire</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Informations complémentaires (optionnel)"
                rows={3}
                maxLength={500}
                className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors resize-none"
              />
            </div>

            {/* Submit */}
            <button
              type="submit"
              disabled={!isValid || sending}
              className="w-full py-3 rounded-xl bg-picoty-red text-white text-sm font-semibold hover:bg-picoty-red-dark active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {sending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Envoyer la demande
                </>
              )}
            </button>
          </form>
        </>
      )}

      {/* ─── History ──────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-5 h-5 text-white/40" />
            <h2 className="text-base font-semibold text-white">Mes demandes</h2>
            <span className="text-sm text-white/40">({total})</span>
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

        <div className="bg-surface-card rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-5 h-5 animate-spin text-picoty-red" />
            </div>
          ) : requests.length === 0 ? (
            <div className="text-center py-12 text-white/40 text-sm">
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
                      <th className="px-4 py-3 font-medium">Station</th>
                      <th className="px-4 py-3 font-medium">Produit</th>
                      <th className="px-4 py-3 font-medium text-right">Quantité</th>
                      <th className="px-4 py-3 font-medium">Livraison</th>
                      <th className="px-4 py-3 font-medium">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {requests.map((r) => (
                      <tr key={r.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3 text-white/60 whitespace-nowrap">
                          {new Date(r.createdAt).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-4 py-3 text-foreground">{r.site.name}</td>
                        <td className="px-4 py-3 text-foreground font-medium">{r.product}</td>
                        <td className="px-4 py-3 text-foreground text-right tabular-nums">
                          {r.quantity.toLocaleString('fr-FR')} L
                        </td>
                        <td className="px-4 py-3 text-white/60">
                          {new Date(r.requestedDate + 'T00:00:00').toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-white/5">
                {requests.map((r) => (
                  <div key={r.id} className="px-4 py-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground">{r.product}</span>
                      <StatusBadge status={r.status} />
                    </div>
                    <div className="flex items-center justify-between text-xs text-white/50">
                      <span>{r.site.name}</span>
                      <span>{r.quantity.toLocaleString('fr-FR')} L</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-white/40">
                      <span>Demandé le {new Date(r.createdAt).toLocaleDateString('fr-FR')}</span>
                      <span>Livraison {new Date(r.requestedDate + 'T00:00:00').toLocaleDateString('fr-FR')}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:text-white disabled:opacity-30 transition-colors"
            >
              Précédent
            </button>
            <span className="text-xs text-white/40">{page} / {totalPages}</span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="px-3 py-1.5 rounded-lg text-xs bg-white/5 text-white/60 hover:text-white disabled:opacity-30 transition-colors"
            >
              Suivant
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const info = STATUS_LABELS[status] ?? { label: status, class: 'bg-white/5 text-white/60' };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-medium ${info.class}`}>
      {info.label}
    </span>
  );
}
