import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Loader2, MapPin, Clock, AlertTriangle, Mail, Check, ChevronLeft, FileText,
} from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { Dropdown } from '../../components/ui/Dropdown';
import { SiteCombobox } from '../../components/ui/SiteCombobox';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { Pagination } from '../../components/ui/Pagination';
import { DatePicker } from '@/components/ui/date-picker';
import { api } from '../../lib/api';
import { useAppContext } from '../../layouts/AppLayout';
import { ErrorState } from '../../components/ErrorState';
import { FREQUENCY_OPTIONS } from '../../types/constants';

const STATUS_OPTIONS = [
  { value: '', label: 'Tous les statuts', dot: 'bg-picoty-gray-700' },
  { value: 'pending', label: 'En attente', dot: 'bg-status-pending' },
  { value: 'overdue', label: 'En retard', dot: 'bg-status-nok' },
];

interface PendingItem {
  id: string;
  status: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  testDefinition: { name: string; frequency: string };
  site: { id: string; name: string; region: string | null };
}

interface TestDetailData {
  id: string;
  status: string;
  dueDate: string;
  testDefinition: {
    name: string;
    frequency: string;
    procedure: string | null;
    questions: Array<{ id: string; label: string; expectedAnswer: string; orderIndex: number }>;
  };
  site: { id: string; name: string };
}

export function PendingTestsPage() {
  const { isAdmin, userSites } = useAppContext();

  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterFrequency, setFilterFrequency] = useState('');
  const [filterSiteId, setFilterSiteId] = useState('');
  const [filterDateFrom, setFilterDateFrom] = useState<Date | undefined>();
  const [filterDateTo, setFilterDateTo] = useState<Date | undefined>();
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [detail, setDetail] = useState<TestDetailData | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // Load sites for the filter (admin)
  const { data: sitesData } = useQuery({
    queryKey: ['sites-list'],
    queryFn: () => api.get('/sites').then((r) => r.data.sites as Array<{ id: string; name: string; region: string | null }>),
    staleTime: 5 * 60_000,
    enabled: isAdmin,
  });

  const sites = isAdmin ? (sitesData ?? []) : userSites.map((s) => ({ id: s.id, name: s.name, region: null }));

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['pending-tests', page, filterStatus, filterFrequency, filterSiteId, filterDateFrom?.toISOString(), filterDateTo?.toISOString()],
    queryFn: () => {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (filterStatus) params.set('status', filterStatus);
      if (filterFrequency) params.set('frequency', filterFrequency);
      if (filterSiteId) params.set('siteId', filterSiteId);
      if (filterDateFrom) params.set('dateFrom', filterDateFrom.toISOString());
      if (filterDateTo) params.set('dateTo', filterDateTo.toISOString());
      return api.get(`/tests/pending?${params}`).then((r) => r.data);
    },
    staleTime: 30_000,
  });

  const tests: PendingItem[] = data?.tests ?? [];
  const pagination = data?.pagination ?? { page: 1, pages: 1, total: 0 };

  const hasFilters = filterStatus || filterFrequency || filterSiteId || filterDateFrom || filterDateTo;
  const clearFilters = () => {
    setFilterStatus('');
    setFilterFrequency('');
    setFilterSiteId('');
    setFilterDateFrom(undefined);
    setFilterDateTo(undefined);
    setPage(1);
  };

  const overdueCount = tests.filter((t) => t.status === 'overdue').length;
  const pendingCount = tests.filter((t) => t.status === 'pending').length;

  const openDetail = (testId: string) => {
    setSelectedTestId(testId);
    setLoadingDetail(true);
    api.get(`/tests/${testId}/detail`)
      .then(({ data: d }) => setDetail(d.test))
      .catch(() => setDetail(null))
      .finally(() => setLoadingDetail(false));
  };

  const closeDetail = () => {
    setSelectedTestId(null);
    setDetail(null);
  };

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
            <ChevronLeft className="w-4 h-4" /> Retour aux tests
          </button>
          <p className="text-white/60 text-center py-8">Test introuvable</p>
        </div>
      );
    }

    const questions = [...(detail.testDefinition.questions ?? [])].sort(
      (a, b) => a.orderIndex - b.orderIndex,
    );

    return (
      <div className="space-y-4">
        <button type="button" onClick={closeDetail} className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors">
          <ChevronLeft className="w-4 h-4" /> Retour aux tests
        </button>

        {/* Header */}
        <div className="bg-surface-card text-white rounded-[20px] overflow-hidden border border-white/5">
          <div className="px-5 py-4 bg-white/5">
            <h1 className="text-xl font-bold">{detail.testDefinition.name}</h1>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              <FrequencyBadge frequency={detail.testDefinition.frequency} />
              <StatusBadge status={detail.status} />
            </div>
          </div>
          <div className="px-5 py-3 space-y-2">
            <div className="flex items-center gap-2 text-sm text-white/60">
              <MapPin className="w-4 h-4 text-picoty-red" />
              {detail.site.name}
            </div>
            <div className="flex items-center gap-2 text-sm text-white/60">
              <Clock className="w-4 h-4 text-white/40" />
              Echeance : {new Date(detail.dueDate).toLocaleDateString('fr-FR')}
            </div>
          </div>
        </div>

        {/* Procedure */}
        {detail.testDefinition.procedure && (
          <Card className="text-sm text-white/60">
            <p className="text-[11px] font-semibold text-white/40 uppercase tracking-wider mb-1">Procedure</p>
            <p>{detail.testDefinition.procedure}</p>
          </Card>
        )}

        {/* Questions */}
        <h2 className="text-base font-bold text-white">Questions ({questions.length})</h2>
        <div className="space-y-2">
          {questions.map((q, idx) => (
            <Card key={q.id} className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center shrink-0 text-[11px] font-bold text-white/50">
                {idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{q.label}</p>
                <p className="text-[11px] text-white/30 mt-1">Reponse attendue : {q.expectedAnswer}</p>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  // ─── List view ────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Tests a realiser</h1>
        {pagination.total > 0 && (
          <span className="text-sm text-white/40">{pagination.total} test{pagination.total > 1 ? 's' : ''}</span>
        )}
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-surface-card rounded-[20px] p-4 text-center border border-white/5">
          <p className="text-2xl font-bold text-white">{pagination.total}</p>
          <p className="text-[11px] text-white/50">Total</p>
        </div>
        <div className="bg-surface-card rounded-[20px] p-4 text-center border border-white/5">
          <p className="text-2xl font-bold text-status-pending">{overdueCount}</p>
          <p className="text-[11px] text-white/50">En retard</p>
        </div>
        <div className="bg-surface-card rounded-[20px] p-4 text-center border border-white/5">
          <p className="text-2xl font-bold text-white/60">{pendingCount}</p>
          <p className="text-[11px] text-white/50">En attente</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-end">
        <Dropdown options={STATUS_OPTIONS} value={filterStatus} onChange={(v) => { setFilterStatus(v); setPage(1); }} placeholder="Statut" />
        <Dropdown options={FREQUENCY_OPTIONS} value={filterFrequency} onChange={(v) => { setFilterFrequency(v); setPage(1); }} placeholder="Periodicite" />
        {sites.length > 1 && (
          <SiteCombobox sites={sites} value={filterSiteId} onChange={(v) => { setFilterSiteId(v); setPage(1); }} allOption placeholder="Site" />
        )}

        <div className="flex items-center gap-1.5">
          <DatePicker value={filterDateFrom} onChange={(d) => { setFilterDateFrom(d); setPage(1); }} placeholder="Du" />
          <span className="text-white/30 text-xs">→</span>
          <DatePicker value={filterDateTo} onChange={(d) => { setFilterDateTo(d); setPage(1); }} placeholder="Au" />
        </div>

        {hasFilters && (
          <button onClick={clearFilters} className="text-xs text-picoty-red hover:text-picoty-red-dark transition-colors font-medium">
            Reinitialiser
          </button>
        )}
      </div>

      {/* List */}
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-7 h-7 animate-spin text-picoty-red" />
        </div>
      ) : tests.length === 0 ? (
        <div className="text-center py-16 space-y-2">
          <Clock className="w-10 h-10 text-white/15 mx-auto" />
          <p className="text-white/40 text-sm">Aucun test en attente</p>
          {hasFilters && (
            <button onClick={clearFilters} className="text-xs text-picoty-red hover:underline">Effacer les filtres</button>
          )}
        </div>
      ) : (
        <div className="space-y-1.5">
          {tests.map((test) => (
            <button
              type="button"
              key={test.id}
              onClick={() => openDetail(test.id)}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-surface-card border border-white/5 hover:bg-white/[0.03] transition-colors text-left cursor-pointer"
            >
              {/* Status indicator */}
              <div className={`w-2 h-2 rounded-full shrink-0 ${
                test.status === 'overdue' ? 'bg-status-pending' : 'bg-white/20'
              }`} />

              {/* Content */}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-white truncate">{test.testDefinition.name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <Link
                    to={`/sites/${test.site.id}`}
                    onClick={(e) => e.stopPropagation()}
                    className="text-[11px] text-white/40 hover:text-picoty-red transition-colors flex items-center gap-0.5 truncate"
                  >
                    <MapPin className="w-3 h-3 shrink-0" />
                    {test.site.name}
                  </Link>
                  {test.site.region && (
                    <span className="text-[10px] text-white/25">{test.site.region}</span>
                  )}
                </div>
              </div>

              {/* Due date */}
              <div className="text-right shrink-0">
                <p className={`text-xs font-medium ${
                  test.status === 'overdue' ? 'text-status-pending' : 'text-white/60'
                }`}>
                  {test.status === 'overdue' && <AlertTriangle className="w-3 h-3 inline mr-0.5 -mt-0.5" />}
                  {new Date(test.dueDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                </p>
                <p className="text-[10px] text-white/30">
                  {new Date(test.periodStart).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                  {' - '}
                  {new Date(test.periodEnd).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                </p>
              </div>

              {/* Reminder button (admin + overdue only) */}
              {isAdmin && test.status === 'overdue' && (
                <ReminderButton testId={test.id} />
              )}

              {/* Badges */}
              <FrequencyBadge frequency={test.testDefinition.frequency} />
              <StatusBadge status={test.status} />
            </button>
          ))}
        </div>
      )}

      {/* Pagination */}
      <Pagination page={page} total={pagination.pages} onChange={setPage} />
    </div>
  );
}

function ReminderButton({ testId }: { testId: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle');

  const send = async () => {
    setState('sending');
    try {
      await api.post(`/tests/${testId}/send-reminder`);
      setState('sent');
    } catch {
      setState('idle');
    }
  };

  if (state === 'sent') {
    return (
      <span className="flex items-center gap-1 text-[11px] text-status-ok shrink-0">
        <Check className="w-3.5 h-3.5" />
        Envoye
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); send(); }}
      disabled={state === 'sending'}
      className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-white/60 hover:text-picoty-red hover:bg-picoty-red/10 transition-colors shrink-0 disabled:opacity-50"
      title="Envoyer un rappel par email"
      aria-label="Envoyer un rappel par email"
    >
      {state === 'sending' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Mail className="w-3.5 h-3.5" />
      )}
      <span className="hidden sm:inline">Rappel</span>
    </button>
  );
}
