import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, ChevronRight } from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { CardListSkeleton } from '../../components/ui/PageSkeletons';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { QuestionForm } from './QuestionForm';
import { api } from '../../lib/api';
import { useAppContext } from '../../layouts/AppLayout';
import { ErrorState } from '../../components/ErrorState';

interface TestQuestion {
  id: string;
  label: string;
  expectedAnswer: string;
  orderIndex: number;
}

interface TestAssignment {
  id: string;
  status: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  controlDate: string | null;
  isConform: boolean | null;
  comment: string | null;
  testDefinition: {
    name: string;
    frequency: string;
    procedure: string | null;
    questions: TestQuestion[];
  };
  site: { id: string; name: string };
}

export function MyTestsPage() {
  const { userSites } = useAppContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const [activeTestId, setActiveTestId] = useState<string | null>(null);
  const [filter, setFilter] = useState<'all' | 'weekly' | 'monthly' | 'quarterly' | 'annual'>('all');
  const [siteFilter, setSiteFilter] = useState<string>('all');
  const hasMultipleSites = userSites.length > 1;

  const { data: testsData, isLoading: loading, isError, refetch } = useQuery({
    queryKey: ['my-tests'],
    queryFn: () => api.get('/tests/my-tests').then(r => r.data),
    staleTime: 30_000,
  });
  const tests: TestAssignment[] = testsData?.tests ?? [];

  useEffect(() => {
    if (!testsData) return;
    const openId = searchParams.get('open');
    if (openId) {
      const found = testsData.tests.find((t: TestAssignment) => t.id === openId);
      if (found) setActiveTestId(openId);
      setSearchParams({}, { replace: true });
    }
  }, [testsData, searchParams, setSearchParams, setActiveTestId]);

  const activeTest = tests.find((t) => t.id === activeTestId);

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-white">Mes tests</h1>
        <CardListSkeleton count={5} />
      </div>
    );
  }

  if (isError) return <ErrorState onRetry={refetch} />;

  const filtered = tests.filter((t) => {
    if (filter !== 'all' && t.testDefinition.frequency !== filter) return false;
    if (siteFilter !== 'all' && t.site.id !== siteFilter) return false;
    return true;
  });
  const overdue = filtered.filter((t) => t.status === 'overdue');
  const pending = filtered.filter((t) => t.status === 'pending');

  // Count by frequency
  const countByFreq = { weekly: 0, monthly: 0, quarterly: 0, annual: 0 };
  for (const t of tests) {
    const f = t.testDefinition.frequency as keyof typeof countByFreq;
    if (f in countByFreq) countByFreq[f]++;
  }

  return (
    <>
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-white">Mes tests</h1>

        {/* Site filter (multi-site users only) */}
        {hasMultipleSites && tests.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <FilterChip active={siteFilter === 'all'} onClick={() => setSiteFilter('all')} label={`Toutes les stations (${tests.length})`} />
            {userSites.map((site) => {
              const count = tests.filter((t) => t.site.id === site.id).length;
              if (count === 0) return null;
              return (
                <FilterChip key={site.id} active={siteFilter === site.id} onClick={() => setSiteFilter(site.id)} label={`${site.name} (${count})`} />
              );
            })}
          </div>
        )}

        {/* Frequency filter tabs */}
        {tests.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            <FilterChip active={filter === 'all'} onClick={() => setFilter('all')} label={`Tous (${tests.length})`} />
            {countByFreq.weekly > 0 && (
              <FilterChip active={filter === 'weekly'} onClick={() => setFilter('weekly')} label={`Hebdo (${countByFreq.weekly})`} color="bg-blue-500" />
            )}
            {countByFreq.monthly > 0 && (
              <FilterChip active={filter === 'monthly'} onClick={() => setFilter('monthly')} label={`Mensuel (${countByFreq.monthly})`} color="bg-amber-500" />
            )}
            {countByFreq.quarterly > 0 && (
              <FilterChip active={filter === 'quarterly'} onClick={() => setFilter('quarterly')} label={`Trimestriel (${countByFreq.quarterly})`} color="bg-emerald-500" />
            )}
            {countByFreq.annual > 0 && (
              <FilterChip active={filter === 'annual'} onClick={() => setFilter('annual')} label={`Annuel (${countByFreq.annual})`} color="bg-purple-500" />
            )}
          </div>
        )}

        {filtered.length === 0 ? (
          <Card>
            <p className="text-gray-500 text-center py-8">
              {tests.length === 0 ? 'Aucun test en attente. Tout est à jour !' : 'Aucun test pour cette fréquence'}
            </p>
          </Card>
        ) : (
          <>
            {overdue.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-status-nok uppercase tracking-wide mb-3">
                  En retard ({overdue.length})
                </h2>
                <div className="space-y-3">
                  {overdue.map((test) => (
                    <TestCard key={test.id} test={test} onOpen={() => setActiveTestId(test.id)} showSite />
                  ))}
                </div>
              </div>
            )}

            {pending.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">
                  À réaliser ({pending.length})
                </h2>
                <div className="space-y-3">
                  {pending.map((test) => (
                    <TestCard key={test.id} test={test} onOpen={() => setActiveTestId(test.id)} showSite />
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Full-screen test form overlay */}
      {activeTest && (activeTest.testDefinition?.questions?.length ?? 0) > 0 && (
        <QuestionForm
          testId={activeTest.id}
          testName={activeTest.testDefinition.name}
          siteName={activeTest.site.name}
          questions={activeTest.testDefinition.questions}
          periodStart={activeTest.periodStart}
          periodEnd={activeTest.periodEnd}
          frequency={activeTest.testDefinition.frequency}
          procedure={activeTest.testDefinition.procedure}
          onComplete={() => {
            setActiveTestId(null);
            queryClient.invalidateQueries({ queryKey: ['my-tests'] });
          }}
          onClose={() => setActiveTestId(null)}
        />
      )}
    </>
  );
}

function FilterChip({ active, onClick, label, color }: { active: boolean; onClick: () => void; label: string; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
        active
          ? `${color ?? 'bg-picoty-red'} text-white`
          : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
      }`}
    >
      {label}
    </button>
  );
}

function TestCard({ test, onOpen, showSite = true }: { test: TestAssignment; onOpen: () => void; showSite?: boolean }) {
  const questions = test.testDefinition?.questions ?? [];
  const isOverdue = test.status === 'overdue';

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full text-left bg-surface-card text-white rounded-[20px] p-4 transition-all active:scale-[0.98] border border-white/5 ${
        isOverdue ? 'border-status-nok/30' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold leading-snug truncate">{test.testDefinition.name}</p>
            <FrequencyBadge frequency={test.testDefinition.frequency} />
          </div>
          {showSite && <p className="text-sm text-gray-500 mt-0.5">{test.site.name}</p>}
          <div className="flex items-center gap-2 mt-2 text-xs text-gray-500">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Echeance {new Date(test.dueDate).toLocaleDateString('fr-FR')}
            </span>
            {questions.length > 0 && (
              <>
                <span className="text-gray-300">|</span>
                <span>{questions.length} point{questions.length > 1 ? 's' : ''}</span>
              </>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <StatusBadge status={test.status} />
          <ChevronRight className="w-5 h-5 text-gray-400" />
        </div>
      </div>
    </button>
  );
}
