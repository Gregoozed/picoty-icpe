import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Calendar, FileText, Loader2, ChevronLeft, ChevronRight, Download,
  Check, X, User, MapPin, MessageSquare, RotateCcw,
} from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { Dropdown } from '../../components/ui/Dropdown';
import { SiteCombobox } from '../../components/ui/SiteCombobox';
import { PdfViewer } from '../../components/ui/PdfViewer';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { Pagination } from '../../components/ui/Pagination';
import { DatePicker } from '@/components/ui/date-picker';
import { useSearchParams } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAppContext } from '../../layouts/AppLayout';
import { ErrorState } from '../../components/ErrorState';
import { FREQUENCY_OPTIONS } from '../../types/constants';
import type { ResponseDetail } from '../../types/tests';

const STATUS_OPTIONS = [
  { value: '', label: 'Tous les statuts', dot: 'bg-picoty-gray-700' },
  { value: 'completed_ok', label: 'Conforme', dot: 'bg-status-ok' },
  { value: 'completed_nok', label: 'Non conforme', dot: 'bg-status-nok' },
];

interface HistoryItem {
  id: string;
  status: string;
  controlDate: string | null;
  completedAt: string | null;
  isConform: boolean | null;
  documentUrl: string | null;
  testDefinition: { name: string; frequency: string };
  site: { id: string; name: string };
}


interface TestDetail {
  id: string;
  status: string;
  completedAt: string;
  controlDate: string;
  dueDate: string;
  isConform: boolean;
  comment: string | null;
  documentUrl: string | null;
  testDefinition: { name: string; frequency: string; procedure: string | null };
  site: { id: string; name: string };
  completedByUser: { id: string; name: string } | null;
  responses: ResponseDetail[];
}

interface SiteOption {
  id: string;
  name: string;
}

export function HistoryPage() {
  const { isAdmin } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const [page, setPage] = useState(1);

  // Filters
  const [filterSiteId, setFilterSiteId] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterFrequency, setFilterFrequency] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState('');
  const [filterDateTo, setFilterDateTo] = useState('');
  const [pdfPreview, setPdfPreview] = useState<{ url: string; filename: string } | null>(null);

  // Detail view
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TestDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Sites query (admin only)
  const { data: sitesData } = useQuery({
    queryKey: ['sites'],
    queryFn: () => api.get('/sites').then(r => r.data),
    enabled: isAdmin,
    staleTime: 10 * 60_000,
  });
  const sites: SiteOption[] = sitesData?.sites ?? [];

  // History query
  const { data: historyData, isLoading: loading, isError, refetch } = useQuery({
    queryKey: ['history', page, filterSiteId, filterStatus, filterFrequency, filterDateFrom, filterDateTo],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterSiteId) params.set('siteId', filterSiteId);
      if (filterStatus) params.set('status', filterStatus);
      if (filterFrequency) params.set('frequency', filterFrequency);
      if (filterDateFrom) params.set('dateFrom', filterDateFrom);
      if (filterDateTo) params.set('dateTo', filterDateTo);
      return api.get(`/tests/history?${params.toString()}`).then(r => r.data);
    },
    staleTime: 30_000,
  });
  const tests: HistoryItem[] = historyData?.tests ?? [];
  const totalPages = historyData?.pagination?.pages ?? 1;

  const handleViewPdf = (docUrl: string) => {
    const filename = docUrl.split('/').pop() ?? 'rapport.pdf';
    setPdfPreview({ url: docUrl, filename });
  };

  const resetFilters = () => {
    setFilterSiteId('');
    setFilterStatus('');
    setFilterFrequency('');
    setFilterDateFrom('');
    setFilterDateTo('');
    setPage(1);
  };

  const openDetail = (testId: string) => {
    setSelectedTestId(testId);
    setLoadingDetail(true);
    api.get(`/tests/${testId}/detail`)
      .then(({ data }) => setDetail(data.test))
      .catch(() => setDetail(null))
      .finally(() => setLoadingDetail(false));
  };

  const closeDetail = () => {
    setSelectedTestId(null);
    setDetail(null);
    // Clear testId from URL if present
    if (searchParams.has('testId')) {
      searchParams.delete('testId');
      setSearchParams(searchParams, { replace: true });
    }
  };

  // Auto-open test detail from URL query param (e.g. from notification click)
  useEffect(() => {
    const testId = searchParams.get('testId');
    if (testId && testId !== selectedTestId) {
      openDetail(testId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ─── Detail view ──────────────────────────────────────────────────
  if (selectedTestId) {
    if (loadingDetail) {
      return (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-picoty-red" />
        </div>
      );
    }

    if (!detail) {
      return (
        <div className="space-y-4">
          <button type="button" onClick={closeDetail} className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors">
            <ChevronLeft className="w-4 h-4" /> Retour a l'historique
          </button>
          <p className="text-white/60 text-center py-8">Test introuvable</p>
        </div>
      );
    }

    const sortedResponses = [...(detail.responses ?? [])].sort(
      (a, b) => a.question.orderIndex - b.question.orderIndex,
    );

    return (
      <div className="space-y-4">
        {/* Back */}
        <button type="button" onClick={closeDetail} className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors">
          <ChevronLeft className="w-4 h-4" /> Retour a l'historique
        </button>

        {/* Header card */}
        <div className="bg-surface-card text-white rounded-[20px] overflow-hidden border border-white/5">
          <div className={`px-5 py-4 ${detail.isConform ? 'bg-status-ok/5' : detail.status === 'pending' || detail.status === 'overdue' ? 'bg-white/5' : 'bg-status-nok/5'}`}>
            <div className="flex items-center justify-between gap-3">
              <h1 className="text-xl font-bold">{detail.testDefinition.name}</h1>
              {detail.documentUrl && (
                <button
                  type="button"
                  onClick={() => handleViewPdf(detail.documentUrl!)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 text-sm text-white hover:bg-white/20 transition-colors shrink-0"
                >
                  <Download className="w-4 h-4" />
                  PDF
                </button>
              )}
            </div>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <FrequencyBadge frequency={detail.testDefinition.frequency} />
              <StatusBadge status={detail.status} />
            </div>
          </div>

          <div className="px-5 py-4 space-y-4">
            {/* Date */}
            <InfoRow icon={<Calendar className="w-4.5 h-4.5 text-picoty-red" />} label="Echeance">
              <span className="text-sm text-white/60">
                {new Date(detail.dueDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
              </span>
            </InfoRow>

            {/* Completed by */}
            {detail.completedByUser && (
              <InfoRow icon={<User className="w-4.5 h-4.5 text-picoty-red" />} label="Realise par">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-picoty-red/10 flex items-center justify-center">
                    <span className="text-picoty-red font-bold text-[11px]">{detail.completedByUser.name.charAt(0)}</span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">{detail.completedByUser.name}</p>
                    {detail.completedAt && (
                      <p className="text-[11px] text-white/40">
                        Le {new Date(detail.completedAt).toLocaleDateString('fr-FR')} a {new Date(detail.completedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    )}
                  </div>
                </div>
              </InfoRow>
            )}

            {/* Site */}
            <InfoRow icon={<MapPin className="w-4.5 h-4.5 text-picoty-red" />} label="Site">
              <span className="text-sm text-white/60">{detail.site.name}</span>
            </InfoRow>

            {/* Comment */}
            {detail.comment && (
              <InfoRow icon={<MessageSquare className="w-4.5 h-4.5 text-white/40" />} label="Commentaire">
                <p className="text-sm text-white/60">{detail.comment}</p>
              </InfoRow>
            )}
          </div>
        </div>

        {/* Responses */}
        {sortedResponses.length > 0 && (
          <>
            <h2 className="text-base font-bold text-white">Réponses ({sortedResponses.length})</h2>
            <div className="space-y-2">
              {sortedResponses.map((r, idx) => (
                <Card key={r.id} className="space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <span className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center shrink-0 text-[11px] font-bold text-white/50">
                        {idx + 1}
                      </span>
                      <p className="text-sm font-medium pt-0.5">{r.question.label}</p>
                    </div>
                    <span className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      r.isConform ? 'bg-status-ok/10 text-status-ok' : 'bg-status-nok/10 text-status-nok'
                    }`}>
                      {r.isConform ? <Check className="w-3 h-3" strokeWidth={3} /> : <X className="w-3 h-3" strokeWidth={3} />}
                      {r.isConform ? 'OK' : 'NOK'}
                    </span>
                  </div>

                  {/* Operator answer */}
                  {r.answer && (
                    <p className="ml-8.5 text-sm text-white/50">Réponse : <span className="text-white/70">{r.answer}</span></p>
                  )}

                  {/* Operator note */}
                  {r.note && (
                    <div className="ml-8.5 px-3 py-2 rounded-lg bg-status-nok/5 border border-status-nok/10">
                      <p className="text-[11px] font-semibold text-status-nok mb-0.5">Note opérateur</p>
                      <p className="text-sm text-white/70">{r.note}</p>
                    </div>
                  )}

                  {/* Admin note */}
                  {r.adminNote && (
                    <div className="ml-8.5 px-3 py-2 rounded-lg bg-blue-500/5 border border-blue-500/10">
                      <p className="text-[11px] font-semibold text-blue-400 mb-0.5">Note admin</p>
                      <p className="text-sm text-white/70">{r.adminNote}</p>
                    </div>
                  )}

                  {/* Attachment */}
                  {r.attachmentUrl && (
                    <div className="ml-8.5">
                      <img
                        src={r.attachmentUrl}
                        alt="Pièce jointe"
                        className="w-28 h-20 object-cover rounded-lg border border-white/10 cursor-pointer hover:opacity-80 transition-opacity"
                        onClick={() => {
                          if (r.attachmentUrl!.endsWith('.pdf')) {
                            handleViewPdf(r.attachmentUrl!);
                          }
                        }}
                      />
                    </div>
                  )}

                  {/* Unsatisfactory flag */}
                  {r.isUnsatisfactory && (
                    <p className="ml-8.5 text-[11px] text-status-nok font-medium">Marqué non satisfaisant par l'admin</p>
                  )}
                </Card>
              ))}
            </div>
          </>
        )}

        {/* No responses (pending/overdue test) */}
        {sortedResponses.length === 0 && (detail.status === 'pending' || detail.status === 'overdue') && (
          <Card>
            <p className="text-white/40 text-center py-6 text-sm">Ce test n'a pas encore été réalisé</p>
          </Card>
        )}

        {/* Replay button (admin only) */}
        {isAdmin && ['completed_ok', 'completed_nok'].includes(detail.status) && (
          <ReplayButton testId={detail.id} onDone={() => { closeDetail(); setPage(1); }} />
        )}

        {/* PDF viewer */}
        {pdfPreview && (
          <PdfViewer url={pdfPreview.url} filename={pdfPreview.filename} fetchWithAuth onClose={() => setPdfPreview(null)} />
        )}
      </div>
    );
  }

  // ─── List view ────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-white">Historique</h1>

      {/* Filters */}
      <Card variant="dark" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {isAdmin && (
            <SiteCombobox
              sites={sites}
              value={filterSiteId}
              onChange={(v) => { setFilterSiteId(v); setPage(1); }}
              allOption
            />
          )}
          <Dropdown
            value={filterStatus}
            onChange={(v) => { setFilterStatus(v); setPage(1); }}
            options={STATUS_OPTIONS}
          />
          <Dropdown
            value={filterFrequency}
            onChange={(v) => { setFilterFrequency(v); setPage(1); }}
            options={FREQUENCY_OPTIONS}
          />
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-white/40 shrink-0">Période</span>
          <div className="flex-1">
            <DatePicker
              value={filterDateFrom}
              onChange={(v) => { setFilterDateFrom(v); setPage(1); }}
              placeholder="Date debut"
            />
          </div>
          <span className="text-xs text-white/30">→</span>
          <div className="flex-1">
            <DatePicker
              value={filterDateTo}
              onChange={(v) => { setFilterDateTo(v); setPage(1); }}
              placeholder="Date fin"
            />
          </div>
        </div>
        {((isAdmin && filterSiteId) || filterStatus || filterFrequency || filterDateFrom || filterDateTo) && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm text-picoty-red hover:underline"
          >
            Reinitialiser les filtres
          </button>
        )}
      </Card>

      {/* Results */}
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-picoty-red" />
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <p className="text-white/60 text-center py-8">Aucun résultat</p>
        </Card>
      ) : (
        <div className="space-y-1.5">
          {tests.map((test) => (
            <button
              key={test.id}
              type="button"
              onClick={() => openDetail(test.id)}
              className="w-full text-left"
            >
              <Card className="flex items-center justify-between gap-3 hover:ring-1 hover:ring-picoty-red/20 transition-all">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{test.testDefinition.name}</p>
                    <FrequencyBadge frequency={test.testDefinition.frequency} />
                  </div>
                  {isAdmin && <p className="text-sm text-white/60">{test.site.name}</p>}
                  <p className="text-xs text-white/60 mt-0.5">
                    {test.controlDate
                      ? new Date(test.controlDate).toLocaleDateString('fr-FR')
                      : test.completedAt
                        ? new Date(test.completedAt).toLocaleDateString('fr-FR')
                        : '-'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {test.documentUrl && (
                    <FileText className="w-4 h-4 text-white/20" />
                  )}
                  <StatusBadge status={test.status} />
                  <ChevronRight className="w-4 h-4 text-white/20" />
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      <Pagination page={page} total={totalPages} onChange={setPage} />

      {/* PDF Viewer modal */}
      {pdfPreview && (
        <PdfViewer url={pdfPreview.url} filename={pdfPreview.filename} fetchWithAuth onClose={() => setPdfPreview(null)} />
      )}
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────

function ReplayButton({ testId, onDone }: { testId: string; onDone: () => void }) {
  const [showModal, setShowModal] = useState(false);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!reason.trim()) return;
    setSubmitting(true);
    try {
      await api.post(`/tests/${testId}/request-replay`, { reason });
      setShowModal(false);
      onDone();
    } catch {
      // ignore
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-500/10 text-blue-400 text-sm font-medium hover:bg-blue-500/20 transition-colors"
      >
        <RotateCcw className="w-4 h-4" />
        Demander un rejeu
      </button>

      {showModal && (
        <>
          <div className="fixed inset-0 bg-black/50 z-50" onClick={() => setShowModal(false)} />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-surface-card rounded-2xl shadow-xl ring-1 ring-white/10 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
              <div className="px-5 py-4 border-b border-white/10">
                <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-blue-400" />
                  Demander un rejeu
                </h3>
              </div>
              <div className="px-5 py-4 space-y-3">
                <p className="text-sm text-white/60">
                  L'ancien test sera archive et un nouveau test sera cree pour le meme site.
                </p>
                <div>
                  <label className="text-sm text-white/60 block mb-1">Raison du rejeu</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={3}
                    placeholder="Preciser la raison..."
                    className="w-full px-3 py-2 bg-surface-elevated border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/30 resize-none"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="flex-1 py-2 rounded-lg bg-white/5 text-white/60 text-sm hover:bg-white/10 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={!reason.trim() || submitting}
                    className="flex-1 py-2 rounded-lg bg-blue-500 text-white text-sm font-medium hover:bg-blue-600 disabled:opacity-50 transition-colors"
                  >
                    {submitting ? 'Envoi...' : 'Confirmer'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}

function InfoRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-9 h-9 rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-xs font-semibold text-white/40 uppercase tracking-wider">{label}</p>
        <div className="mt-0.5">{children}</div>
      </div>
    </div>
  );
}
