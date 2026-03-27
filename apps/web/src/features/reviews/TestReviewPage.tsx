import { useState, useEffect, useMemo, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar, User, MapPin, MessageSquare, Check, X, CheckCircle2, Clock, Search } from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { PdfViewer } from '../../components/ui/PdfViewer';
import { api } from '../../lib/api';
import type { ResponseDetail } from '../../types/tests';

interface PendingTest {
  id: string;
  status: string;
  completedAt: string;
  controlDate: string;
  isConform: boolean;
  comment: string | null;
  testDefinition: { name: string; frequency: string; procedure: string | null };
  site: { id: string; name: string };
  completedByUser: { id: string; name: string } | null;
}

interface TestDetail extends PendingTest {
  periodStart: string;
  periodEnd: string;
  dueDate: string;
  responses: ResponseDetail[];
}

interface ReviewState {
  responseId: string;
  adminNote: string;
  isUnsatisfactory: boolean;
}

export function TestReviewPage() {
  const [tests, setTests] = useState<PendingTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TestDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [reviews, setReviews] = useState<Record<string, ReviewState>>({});
  const [submitting, setSubmitting] = useState(false);
  const [pdfPreview, setPdfPreview] = useState<{ url: string; filename: string } | null>(null);
  const [filterSiteId, setFilterSiteId] = useState<string>('');
  const [filterSiteQuery, setFilterSiteQuery] = useState('');
  const [siteDropdownOpen, setSiteDropdownOpen] = useState(false);
  const siteSearchRef = useRef<HTMLDivElement>(null);
  const [filterConformity, setFilterConformity] = useState<string>(''); // '' | 'conform' | 'non_conform'

  useEffect(() => {
    fetchPending();
  }, []);

  // Unique sites for filter
  const siteOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tests) map.set(t.site.id, t.site.name);
    return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [tests]);

  // Suggestions filtered by query
  const siteSuggestions = useMemo(() => {
    if (!filterSiteQuery.trim()) return siteOptions;
    const q = filterSiteQuery.toLowerCase();
    return siteOptions.filter((s) => s.name.toLowerCase().includes(q));
  }, [siteOptions, filterSiteQuery]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (siteSearchRef.current && !siteSearchRef.current.contains(e.target as Node)) {
        setSiteDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Filtered list
  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      if (filterSiteId && t.site.id !== filterSiteId) return false;
      if (filterConformity === 'conform' && !t.isConform) return false;
      if (filterConformity === 'non_conform' && t.isConform) return false;
      return true;
    });
  }, [tests, filterSiteId, filterConformity]);

  const fetchPending = () => {
    setLoading(true);
    api.get('/tests/pending-review')
      .then(({ data }) => setTests(data.tests))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  const loadDetail = (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    api.get(`/tests/${id}/detail`)
      .then(({ data }) => {
        setDetail(data.test);
        // Init review state from existing data
        const init: Record<string, ReviewState> = {};
        for (const r of data.test.responses ?? []) {
          init[r.id] = {
            responseId: r.id,
            adminNote: r.adminNote ?? '',
            isUnsatisfactory: r.isUnsatisfactory ?? false,
          };
        }
        setReviews(init);
      })
      .catch(() => {})
      .finally(() => setLoadingDetail(false));
  };

  const updateReview = (responseId: string, field: 'adminNote' | 'isUnsatisfactory', value: string | boolean) => {
    setReviews((prev) => ({
      ...prev,
      [responseId]: { ...prev[responseId]!, [field]: value },
    }));
  };

  const handleDecision = async (decision: 'completed_ok' | 'completed_nok') => {
    if (!selectedId) return;
    setSubmitting(true);
    try {
      await api.post(`/tests/${selectedId}/review`, {
        decision,
        responseReviews: Object.values(reviews).map((r) => ({
          responseId: r.responseId,
          adminNote: r.adminNote || undefined,
          isUnsatisfactory: r.isUnsatisfactory,
        })),
      });
      setSelectedId(null);
      setDetail(null);
      fetchPending();
    } catch {
      // handled by interceptor
    } finally {
      setSubmitting(false);
    }
  };

  const goBack = () => {
    setSelectedId(null);
    setDetail(null);
  };

  // ─── Detail view ────────────────────────────────────────────────────
  if (selectedId && detail) {
    const sortedResponses = [...(detail.responses ?? [])].sort(
      (a, b) => a.question.orderIndex - b.question.orderIndex,
    );

    return (
      <div className="space-y-4">
        {/* Back button */}
        <button
          type="button"
          onClick={goBack}
          className="flex items-center gap-2 text-sm text-gray-400 hover:text-picoty-red transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          Retour aux validations
        </button>

        {/* Header — Yoobic inspired */}
        <div className="bg-surface-card text-white rounded-[20px] overflow-hidden border border-white/5">
          {/* Title bar */}
          <div className={`px-6 py-5 ${detail.isConform ? 'bg-status-ok/5' : 'bg-status-nok/5'}`}>
            <h1 className="text-xl font-bold">{detail.testDefinition.name}</h1>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <FrequencyBadge frequency={detail.testDefinition.frequency} />
              <StatusBadge status="pending_review" />
            </div>
          </div>

          {/* Timeline info */}
          <div className="px-6 py-5 space-y-5">
            {/* Date limite */}
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5 text-picoty-red" />
              </div>
              <div>
                <p className="font-semibold">Date limite</p>
                <span className="inline-block mt-1 px-3 py-1 rounded-full bg-white/5 text-sm text-white/60">
                  {new Date(detail.dueDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                </span>
              </div>
            </div>

            {/* Realise par */}
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
                <User className="w-5 h-5 text-picoty-red" />
              </div>
              <div>
                <p className="font-semibold">Realise par</p>
                <div className="flex items-center gap-3 mt-1">
                  <div className="w-9 h-9 rounded-full bg-picoty-red/10 flex items-center justify-center">
                    <span className="text-picoty-red font-bold text-sm">
                      {(detail.completedByUser?.name ?? '?').charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium">{detail.completedByUser?.name ?? 'Inconnu'}</p>
                    <p className="text-xs text-white/60">
                      Le {new Date(detail.completedAt).toLocaleDateString('fr-FR')} a {new Date(detail.completedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Site */}
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
                <MapPin className="w-5 h-5 text-picoty-red" />
              </div>
              <div>
                <p className="font-semibold">Site</p>
                <p className="text-sm text-white/60 mt-1">{detail.site.name}</p>
              </div>
            </div>

            {/* Commentaire operateur */}
            {detail.comment && (
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-5 h-5 text-white/60" />
                </div>
                <div>
                  <p className="font-semibold">Commentaire</p>
                  <p className="text-sm text-white/60 mt-1">{detail.comment}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Questions & Responses */}
        <h2 className="text-lg font-bold text-white">Reponses</h2>

        <div className="space-y-3">
          {sortedResponses.map((r, idx) => {
            const review = reviews[r.id];
            return (
              <Card key={r.id} className="space-y-3">
                {/* Question header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-white/5 flex items-center justify-center shrink-0 text-xs font-bold text-white/60">
                      {idx + 1}
                    </span>
                    <p className="text-sm font-medium pt-0.5">{r.question.label}</p>
                  </div>
                  <span className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
                    r.isConform
                      ? 'bg-status-ok-light text-status-ok'
                      : 'bg-status-nok-light text-status-nok'
                  }`}>
                    {r.isConform ? (
                      <Check className="w-3.5 h-3.5" strokeWidth={3} />
                    ) : (
                      <X className="w-3.5 h-3.5" strokeWidth={3} />
                    )}
                    {r.isConform ? 'Conforme' : 'Non conforme'}
                  </span>
                </div>

                {/* Note operateur */}
                {r.note && (
                  <div className="ml-10 px-3 py-2 rounded-lg bg-status-nok/5 border border-status-nok/10">
                    <p className="text-xs font-semibold text-status-nok mb-0.5">Note operateur</p>
                    <p className="text-sm">{r.note}</p>
                  </div>
                )}

                {/* Photo piece jointe */}
                {r.attachmentUrl && (
                  <div className="ml-10">
                    <img
                      src={r.attachmentUrl}
                      alt="Piece jointe"
                      className="w-32 h-24 object-cover rounded-lg border border-gray-200 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => {
                        if (r.attachmentUrl!.endsWith('.pdf')) {
                          setPdfPreview({ url: r.attachmentUrl!, filename: 'piece-jointe.pdf' });
                        }
                      }}
                    />
                  </div>
                )}

                {/* Admin review section */}
                <div className="ml-10 pt-2 border-t border-white/10 space-y-2">
                  {/* Unsatisfactory checkbox */}
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={review?.isUnsatisfactory ?? false}
                      onChange={(e) => updateReview(r.id, 'isUnsatisfactory', e.target.checked)}
                      className="w-4 h-4 rounded border-gray-300 text-status-nok focus:ring-status-nok/30 cursor-pointer"
                    />
                    <span className="text-sm text-white/60 group-hover:text-white transition-colors">
                      Marquer comme non satisfaisant
                    </span>
                  </label>

                  {/* Admin comment */}
                  <textarea
                    value={review?.adminNote ?? ''}
                    onChange={(e) => updateReview(r.id, 'adminNote', e.target.value)}
                    placeholder="Commentaire admin (optionnel)..."
                    rows={2}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 bg-white/5 text-white focus:outline-none focus:ring-2 focus:ring-picoty-red/30 focus:border-picoty-red/50 resize-none transition-all placeholder:text-gray-400"
                  />
                </div>
              </Card>
            );
          })}
        </div>

        {/* Decision buttons — sticky bottom */}
        <div className="sticky bottom-0 bg-surface-base/95 backdrop-blur-sm border-t border-white/10 -mx-4 sm:-mx-6 px-4 sm:px-6 py-4 flex items-center gap-3">
          <button
            type="button"
            onClick={() => handleDecision('completed_nok')}
            disabled={submitting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-status-nok text-white rounded-xl font-semibold hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            <X className="w-5 h-5" />
            Non conforme
          </button>
          <button
            type="button"
            onClick={() => handleDecision('completed_ok')}
            disabled={submitting}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-status-ok text-white rounded-xl font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            <Check className="w-5 h-5" />
            Conforme
          </button>
        </div>

        {pdfPreview && (
          <PdfViewer
            url={pdfPreview.url}
            filename={pdfPreview.filename}
            fetchWithAuth
            onClose={() => setPdfPreview(null)}
          />
        )}
      </div>
    );
  }

  // ─── Loading detail ─────────────────────────────────────────────────
  if (selectedId && loadingDetail) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin w-8 h-8 border-4 border-picoty-red border-t-transparent rounded-full" />
      </div>
    );
  }

  // ─── List view ──────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Validations</h1>
        {tests.length > 0 && (
          <span className="bg-blue-900/30 text-blue-300 text-sm font-semibold px-3 py-1 rounded-full">
            {tests.length} en attente
          </span>
        )}
      </div>

      {/* Filters */}
      {tests.length > 0 && (
        <div className="flex items-center gap-3 flex-wrap">
          {/* Site search */}
          <div ref={siteSearchRef} className="relative">
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 bg-surface-card text-sm text-white focus-within:ring-1 focus-within:ring-picoty-red/30">
              <Search className="w-4 h-4 text-white/40 shrink-0" />
              <input
                type="text"
                value={filterSiteId ? siteOptions.find((s) => s.id === filterSiteId)?.name ?? filterSiteQuery : filterSiteQuery}
                onChange={(e) => {
                  setFilterSiteQuery(e.target.value);
                  setFilterSiteId('');
                  setSiteDropdownOpen(true);
                }}
                onFocus={() => setSiteDropdownOpen(true)}
                placeholder="Rechercher un site..."
                className="bg-transparent outline-none placeholder:text-white/40 w-40 sm:w-48"
              />
              {filterSiteId && (
                <button
                  type="button"
                  onClick={() => { setFilterSiteId(''); setFilterSiteQuery(''); }}
                  className="text-white/40 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            {siteDropdownOpen && siteSuggestions.length > 0 && (
              <div className="absolute z-20 top-full mt-1 left-0 w-64 max-h-48 overflow-y-auto rounded-lg border border-white/10 bg-surface-card shadow-xl">
                {siteSuggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setFilterSiteId(s.id);
                      setFilterSiteQuery('');
                      setSiteDropdownOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-white/5 transition-colors ${
                      s.id === filterSiteId ? 'text-picoty-red' : 'text-white'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            )}
            {siteDropdownOpen && filterSiteQuery && siteSuggestions.length === 0 && (
              <div className="absolute z-20 top-full mt-1 left-0 w-64 rounded-lg border border-white/10 bg-surface-card shadow-xl px-3 py-2 text-sm text-white/40">
                Aucun site trouve
              </div>
            )}
          </div>
          <select
            value={filterConformity}
            onChange={(e) => setFilterConformity(e.target.value)}
            className="px-3 py-2 rounded-lg border border-white/10 bg-surface-card text-sm text-white focus:outline-none focus:ring-1 focus:ring-picoty-red/30"
          >
            <option value="">Tous les statuts</option>
            <option value="conform">Conforme</option>
            <option value="non_conform">Non conforme</option>
          </select>
          {(filterSiteId || filterConformity) && (
            <button
              type="button"
              onClick={() => { setFilterSiteId(''); setFilterSiteQuery(''); setFilterConformity(''); }}
              className="text-xs text-white/40 hover:text-white transition-colors"
            >
              Reinitialiser
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-picoty-red border-t-transparent rounded-full" />
        </div>
      ) : tests.length === 0 ? (
        <Card>
          <div className="text-center py-12 space-y-3">
            <CheckCircle2 className="w-12 h-12 text-gray-300 mx-auto" strokeWidth={1.5} />
            <p className="text-sm text-white/60">Aucun test en attente de validation</p>
          </div>
        </Card>
      ) : filteredTests.length === 0 ? (
        <Card>
          <div className="text-center py-8 space-y-2">
            <p className="text-sm text-white/60">Aucun test ne correspond aux filtres</p>
            <button
              type="button"
              onClick={() => { setFilterSiteId(''); setFilterSiteQuery(''); setFilterConformity(''); }}
              className="text-sm text-picoty-red hover:underline"
            >
              Reinitialiser les filtres
            </button>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredTests.map((test) => (
            <button
              key={test.id}
              type="button"
              onClick={() => loadDetail(test.id)}
              className="w-full text-left"
            >
              <Card className="hover:border-picoty-red/20 hover:shadow-md transition-all">
                <div className="flex items-center gap-4">
                  {/* Status indicator */}
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                    test.isConform ? 'bg-status-ok/10' : 'bg-status-nok/10'
                  }`}>
                    {test.isConform
                      ? <Check className="w-6 h-6 text-status-ok" />
                      : <X className="w-6 h-6 text-status-nok" />
                    }
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold">{test.testDefinition.name}</p>
                      <FrequencyBadge frequency={test.testDefinition.frequency} />
                    </div>
                    <p className="text-sm text-white/60 mt-0.5">{test.site.name}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-white/60">
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        {test.completedByUser?.name ?? 'Inconnu'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {new Date(test.completedAt).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>

                  {/* Arrow */}
                  <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
                </div>
              </Card>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
