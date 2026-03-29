import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, FolderOpen, Calendar, ArrowRight, ChevronRight, CheckCircle2, AlertTriangle, BarChart3, MapPin, FileWarning } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { api } from '../../lib/api';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { DashboardSkeleton, CardListSkeleton } from '../../components/ui/PageSkeletons';
import { ErrorState } from '../../components/ErrorState';

interface TestAssignment {
  id: string;
  status: string;
  dueDate: string;
  testDefinition: { name: string; frequency: string };
  site: { id: string; name: string };
}

interface DashboardPageProps {
  userName: string;
  userRole: string;
  userSites: { id: string; name: string; region: string | null; dhycaId?: string }[];
  userEntity?: { id: string; name: string; slug: string } | null;
}

export function DashboardPage({ userName, userRole, userSites, userEntity }: DashboardPageProps) {
  const isAdmin = userRole === 'icpe_admin' || userRole === 'super_admin';

  return (
    <div className="space-y-6">
      <h1 className="text-[clamp(28px,4vw,40px)] font-bold text-white">
        Bonjour, {userName} !
      </h1>

      {isAdmin ? <AdminDashboard /> : <UserDashboard userSites={userSites} userEntity={userEntity} />}
    </div>
  );
}

// ─── Admin dashboard ──────────────────────────────────────────────────

function AdminDashboard() {
  const { data: dashboardData, isLoading: loadingDashboard, isError: isErrorDashboard, refetch: refetchDashboard } = useQuery({
    queryKey: ['conformity-dashboard'],
    queryFn: () => api.get('/conformity/dashboard').then(r => r.data),
    staleTime: 5 * 60_000, // 5 min
  });
  const kpis = dashboardData?.kpis ?? null;

  const loading = loadingDashboard;

  if (loading) {
    return <DashboardSkeleton />;
  }

  if (isErrorDashboard) return <ErrorState onRetry={refetchDashboard} />;

  return (
    <>
      {/* KPI row — dark metric cards */}
      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-picoty-red">{kpis.totalSites}</p>
            <p className="text-xs text-white/60 mt-1">Sites</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className={`text-4xl font-bold ${kpis.conformityRate >= 80 ? 'text-status-ok' : kpis.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'}`}>
              {kpis.conformityRate}%
            </p>
            <p className="text-xs text-white/60 mt-1">Conformité</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-status-ok">{kpis.completedCount ?? 0}</p>
            <p className="text-xs text-white/60 mt-1">Tests faits</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-status-pending">{kpis.overdueCount}</p>
            <p className="text-xs text-white/60 mt-1">En retard</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-status-nok">{kpis.nonConformCount}</p>
            <p className="text-xs text-white/60 mt-1">Non conformes</p>
          </div>
        </div>
      )}

      {/* Situation globale — dark card */}
      <div className="bg-surface-card rounded-[20px] p-5 space-y-4">
        <h2 className="font-semibold text-white">Situation globale</h2>

        <div className="flex flex-wrap gap-3">
          {kpis && kpis.overdueCount > 0 && (
            <div className="flex items-center gap-3 bg-status-nok/10 rounded-xl px-4 py-3 flex-1 min-w-[200px]">
              <AlertTriangle className="w-5 h-5 text-status-nok shrink-0" />
              <span className="text-status-nok font-semibold text-sm">{kpis.overdueCount} tests en retard</span>
            </div>
          )}

          {kpis && (
            <div className="flex items-center gap-3 bg-status-pending/10 rounded-xl px-4 py-3 flex-1 min-w-[200px]">
              <Clock className="w-5 h-5 text-status-pending shrink-0" />
              <span className="text-status-pending font-semibold text-sm">{kpis.pendingCount ?? 0} tests en attente</span>
            </div>
          )}

          {kpis && (kpis.vpExpiringCount > 0 || kpis.vpExpiredCount > 0) && (
            <Link to="/documents" className="flex items-center gap-3 bg-amber-500/10 rounded-xl px-4 py-3 flex-1 min-w-[200px] hover:bg-amber-500/15 transition-colors">
              <FileWarning className="w-5 h-5 text-amber-400 shrink-0" />
              <span className="text-amber-400 font-semibold text-sm">
                {kpis.vpExpiredCount > 0 && `${kpis.vpExpiredCount} VP expiré${kpis.vpExpiredCount > 1 ? 's' : ''}`}
                {kpis.vpExpiredCount > 0 && kpis.vpExpiringCount > 0 && ' · '}
                {kpis.vpExpiringCount > 0 && `${kpis.vpExpiringCount} VP bientôt`}
              </span>
            </Link>
          )}
        </div>

        {kpis && (
          <div className="flex items-center gap-4 pt-2">
            <DonutChart pct={kpis.conformityRate} />
            <p className="text-sm text-white/60">Taux de conformité global</p>
          </div>
        )}
      </div>

      {/* Shortcuts row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/documents" className="bg-picoty-red rounded-[20px] p-6 text-white hover:bg-picoty-red/90 transition-colors">
          <FolderOpen className="w-8 h-8 opacity-80 mb-3" />
          <p className="font-bold text-lg">Classeur ICPE</p>
          <p className="text-sm opacity-80">Documents réglementaires</p>
        </Link>

        <Link to="/calendar" className="bg-surface-card rounded-[20px] p-6 text-white hover:bg-white/5 transition-all border border-white/5">
          <Calendar className="w-8 h-8 text-picoty-red mb-3" />
          <p className="font-bold text-lg">Calendrier</p>
          <p className="text-sm text-white/60">Planification des tests</p>
        </Link>

        <Link to="/history" className="bg-surface-card rounded-[20px] p-6 text-white hover:bg-white/5 transition-all border border-white/5">
          <BarChart3 className="w-8 h-8 text-picoty-red mb-3" />
          <p className="font-bold text-lg">Historique</p>
          <p className="text-sm text-white/60">Tests et rapports</p>
        </Link>
      </div>

    </>
  );
}

// ─── User (station manager) dashboard ─────────────────────────────────

interface UserDashboardProps {
  userSites: { id: string; name: string; region: string | null; dhycaId?: string }[];
  userEntity?: { id: string; name: string; slug: string } | null;
}

function UserDashboard({ userSites, userEntity }: UserDashboardProps) {
  const [siteFilter, setSiteFilter] = useState<string>('all');
  const hasMultipleSites = userSites.length > 1;

  const { data: testsData, isLoading: loading, isError: isErrorTests, refetch: refetchTests } = useQuery({
    queryKey: ['my-tests'],
    queryFn: () => api.get('/tests/my-tests').then(r => r.data),
    staleTime: 30_000, // 30s
  });
  const allTests: TestAssignment[] = testsData?.tests ?? [];

  if (loading) {
    return <CardListSkeleton count={5} />;
  }

  if (isErrorTests) return <ErrorState onRetry={refetchTests} />;

  const tests = siteFilter === 'all' ? allTests : allTests.filter((t) => t.site.id === siteFilter);
  const overdue = tests.filter((t) => t.status === 'overdue');
  const pending = tests.filter((t) => t.status === 'pending');
  const nextTest = overdue[0] ?? pending[0];
  const defaultSiteId = userSites.length === 1 ? userSites[0].id : undefined;
  const activeSiteId = siteFilter !== 'all' ? siteFilter : defaultSiteId;

  const daysUntil = (dateStr: string) => {
    const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return `${Math.abs(diff)}j de retard`;
    if (diff === 0) return "Aujourd'hui";
    if (diff === 1) return 'Demain';
    return `Dans ${diff}j`;
  };

  return (
    <>
      {/* Site & entity info */}
      <div className="flex items-center gap-2 text-sm text-white/50 flex-wrap">
        {userSites.map((site, i) => (
          <span key={site.id} className="flex items-center gap-1.5">
            {i > 0 && <span className="text-white/20">|</span>}
            <MapPin className="w-3.5 h-3.5 text-picoty-red" />
            <span className="text-white font-medium">{site.name}</span>
            {site.dhycaId && <span>N° {site.dhycaId}</span>}
          </span>
        ))}
        {userEntity && (
          <span className="text-white/30">· {userEntity.name}</span>
        )}
      </div>

      {/* Site filter (multi-site users) */}
      {hasMultipleSites && allTests.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSiteFilter('all')}
            className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              siteFilter === 'all' ? 'bg-picoty-red text-white' : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
            }`}
          >
            Toutes ({allTests.length})
          </button>
          {userSites.map((site) => {
            const count = allTests.filter((t) => t.site.id === site.id).length;
            if (count === 0) return null;
            return (
              <button
                key={site.id}
                type="button"
                onClick={() => setSiteFilter(site.id)}
                className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  siteFilter === site.id ? 'bg-picoty-red text-white' : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
                }`}
              >
                {site.name} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* CTA: next test — accent card */}
      {nextTest && (
        <Link
          to={`/tests?open=${nextTest.id}`}
          className={`block rounded-[20px] p-5 transition-all active:scale-[0.98] ${
            nextTest.status === 'overdue'
              ? 'bg-status-nok text-white'
              : 'bg-picoty-red text-white'
          }`}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-sm opacity-80 font-medium">
                {nextTest.status === 'overdue' ? 'En retard' : 'Prochain test'}
              </p>
              <p className="text-lg font-bold truncate mt-1">{nextTest.testDefinition.name}</p>
              <p className="text-sm opacity-80 mt-0.5">
                {nextTest.site.name} · {daysUntil(nextTest.dueDate)}
              </p>
            </div>
            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <ArrowRight className="w-6 h-6" />
            </div>
          </div>
        </Link>
      )}

      {/* Counters — dark cards */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-surface-card rounded-[20px] p-4 text-center">
          <p className="text-3xl font-bold text-status-nok">{overdue.length}</p>
          <p className="text-xs text-white/60 mt-1">En retard</p>
        </div>
        <div className="bg-surface-card rounded-[20px] p-4 text-center">
          <p className="text-3xl font-bold text-status-pending">{pending.length}</p>
          <p className="text-xs text-white/60 mt-1">À faire</p>
        </div>
        <div className="bg-surface-card rounded-[20px] p-4 text-center">
          <p className="text-3xl font-bold text-status-ok">{testsData?.completedThisMonth ?? 0}</p>
          <p className="text-xs text-white/60 mt-1">Fait ce mois</p>
        </div>
      </div>

      {/* Tests de la semaine */}
      <WeeklyTests tests={tests} />

      {/* Documents VP expirants */}
      <ExpiringVpDocs siteIds={activeSiteId ? [activeSiteId] : userSites.map((s) => s.id)} />

      {/* Tasks list — dark card */}
      {tests.length > 0 && (
        <div className="bg-surface-card rounded-[20px] text-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold text-white">À réaliser</h2>
              <Badge variant="secondary" className="bg-white/10 text-white/60 text-[10px]">
                {tests.length}
              </Badge>
            </div>
            <Link to="/tests" className="text-sm font-medium text-picoty-red hover:underline">Commencer</Link>
          </div>
          <Separator className="bg-white/10" />
          <div className="divide-y divide-white/10">
            {tests.map((test) => {
              const isOverdue = test.status === 'overdue';
              return (
                <Link
                  key={test.id}
                  to={`/tests?open=${test.id}`}
                  className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/5 transition-colors"
                >
                  <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOverdue ? 'bg-status-nok' : 'bg-status-pending'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-white truncate">{test.testDefinition.name}</p>
                      <FrequencyBadge frequency={test.testDefinition.frequency} />
                    </div>
                    <span className={`text-xs font-medium ${isOverdue ? 'text-red-600' : 'text-white/60'}`}>
                      {test.site.name} · {daysUntil(test.dueDate)}
                    </span>
                  </div>
                  <ChevronRight className="w-5 h-5 text-white/40 shrink-0" />
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {tests.length === 0 && (
        <div className="bg-status-ok/10 rounded-[20px] p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-status-ok mx-auto mb-3" />
          <p className="text-lg font-semibold text-status-ok">Tout est à jour !</p>
          <p className="text-sm text-status-ok/80 mt-1">Aucun test en attente</p>
        </div>
      )}

      {/* Quick links */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          to={defaultSiteId ? `/documents/${defaultSiteId}` : '/documents'}
          className="bg-picoty-red rounded-[20px] p-5 text-white hover:bg-picoty-red/90 transition-colors"
        >
          <FolderOpen className="w-7 h-7 opacity-80 mb-2" />
          <p className="font-bold">Documents</p>
          <p className="text-xs opacity-80 mt-0.5">Classeur ICPE</p>
        </Link>
        <Link to="/calendar" className="bg-surface-card rounded-[20px] p-5 text-white border border-white/5 hover:bg-white/5 transition-all">
          <Calendar className="w-7 h-7 text-picoty-red mb-2" />
          <p className="font-bold">Calendrier</p>
          <p className="text-xs text-white/60 mt-0.5">Planning des tests</p>
        </Link>
      </div>
    </>
  );
}

// ─── Weekly Tests ─────────────────────────────────────────────────────

function WeeklyTests({ tests }: { tests: TestAssignment[] }) {
  const now = new Date();
  const startOfWeek = new Date(now);
  const day = startOfWeek.getDay();
  startOfWeek.setDate(startOfWeek.getDate() - (day === 0 ? 6 : day - 1)); // Monday
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(endOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);

  const weekTests = tests.filter((t) => {
    const d = new Date(t.dueDate);
    return d >= startOfWeek && d <= endOfWeek;
  });

  if (weekTests.length === 0) return null;

  // Group by day
  const byDay = new Map<string, TestAssignment[]>();
  for (const t of weekTests) {
    const d = new Date(t.dueDate);
    const label = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
    const key = label.charAt(0).toUpperCase() + label.slice(1);
    if (!byDay.has(key)) byDay.set(key, []);
    byDay.get(key)!.push(t);
  }

  return (
    <div className="bg-surface-card rounded-[20px] overflow-hidden">
      <div className="px-5 py-4">
        <h2 className="font-semibold text-white flex items-center gap-2">
          <Calendar className="w-4 h-4 text-picoty-red" />
          Tests de la semaine
          <span className="text-xs text-white/40 font-normal ml-1">{weekTests.length}</span>
        </h2>
      </div>
      <Separator className="bg-white/10" />
      <div className="divide-y divide-white/5">
        {[...byDay.entries()].map(([dayLabel, dayTests]) => (
          <div key={dayLabel} className="px-5 py-3">
            <p className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">{dayLabel}</p>
            <div className="space-y-2">
              {dayTests.map((t) => (
                <Link
                  key={t.id}
                  to={`/tests?open=${t.id}`}
                  className="flex items-center gap-3 hover:bg-white/5 rounded-lg px-2 py-1.5 -mx-2 transition-colors"
                >
                  <div className={`w-2 h-2 rounded-full shrink-0 ${t.status === 'overdue' ? 'bg-status-nok' : 'bg-status-pending'}`} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-white truncate block">{t.testDefinition.name}</span>
                    <span className="text-xs text-white/40">{t.site.name}</span>
                  </div>
                  <FrequencyBadge frequency={t.testDefinition.frequency} />
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Expiring VP Documents ──────────────────────────────────────────

interface ExpiringDoc {
  id: string;
  name: string;
  siteName: string;
  siteId: string;
  folderName: string;
  slotName: string;
  expiresAt: string;
}

function ExpiringVpDocs({ siteIds }: { siteIds: string[] }) {
  const { data } = useQuery({
    queryKey: ['expiring-documents', siteIds],
    queryFn: () => api.get<{ documents: ExpiringDoc[] }>(`/documents/expiring?siteIds=${siteIds.join(',')}&days=60`).then((r) => r.data),
    staleTime: 5 * 60_000,
    enabled: siteIds.length > 0,
  });

  const docs = data?.documents ?? [];
  if (docs.length === 0) return null;

  const daysUntilExpiry = (dateStr: string) => {
    return Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="bg-surface-card rounded-[20px] overflow-hidden">
      <div className="px-5 py-4">
        <h2 className="font-semibold text-white flex items-center gap-2">
          <FileWarning className="w-4 h-4 text-amber-400" />
          Documents VP expirants
          <span className="text-xs text-white/40 font-normal ml-1">{docs.length}</span>
        </h2>
      </div>
      <Separator className="bg-white/10" />
      <div className="divide-y divide-white/5">
        {docs.map((doc) => {
          const days = daysUntilExpiry(doc.expiresAt);
          const urgent = days <= 15;
          return (
            <Link
              key={doc.id}
              to={`/documents/${doc.siteId}`}
              className="flex items-center gap-3 px-5 py-3 hover:bg-white/5 transition-colors"
            >
              {urgent ? (
                <AlertTriangle className="w-4 h-4 text-status-nok shrink-0" />
              ) : (
                <Clock className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white truncate">{doc.slotName || doc.name}</p>
                <p className="text-xs text-white/40">{doc.siteName}</p>
              </div>
              <span className={`text-xs font-medium whitespace-nowrap ${urgent ? 'text-status-nok' : 'text-amber-400'}`}>
                {days <= 0 ? 'Expiré' : `${days}j`}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

// ─── Shared components ────────────────────────────────────────────────

function DonutChart({ pct }: { pct: number }) {
  const r = 28;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (pct / 100) * circumference;

  return (
    <div className="relative w-16 h-16 shrink-0">
      <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#2a2a2a" strokeWidth="5" />
        <circle
          cx="32" cy="32" r={r}
          fill="none"
          stroke="#C8102E"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
        {pct}%
      </span>
    </div>
  );
}
