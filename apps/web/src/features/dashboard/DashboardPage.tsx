import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Clock, ClipboardList, FolderOpen, Calendar, ArrowRight, ChevronRight, CheckCircle2, AlertTriangle, BarChart3, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { api } from '../../lib/api';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { DashboardSkeleton, CardListSkeleton } from '../../components/ui/PageSkeletons';

interface TestAssignment {
  id: string;
  status: string;
  dueDate: string;
  testDefinition: { name: string; frequency: string };
  site: { id: string; name: string };
}

interface TestDefinitionItem {
  id: string;
  name: string;
  frequency: string;
}

interface SiteItem {
  id: string;
  name: string;
  region: string | null;
  globalStatus: 'ok' | 'nok' | 'pending';
  conformityRate: number;
  stats: { total: number; ok: number; nok: number; pending: number; overdue: number };
}

interface DashboardPageProps {
  userName: string;
  userRole: string;
  userSites: { id: string; name: string; region: string | null }[];
}

export function DashboardPage({ userName, userRole, userSites }: DashboardPageProps) {
  const isAdmin = userRole === 'icpe_admin' || userRole === 'super_admin';

  return (
    <div className="space-y-6">
      <h1 className="text-[clamp(28px,4vw,40px)] font-bold text-white">
        Bonjour, {userName} !
      </h1>

      {isAdmin ? <AdminDashboard /> : <UserDashboard userSites={userSites} />}
    </div>
  );
}

// ─── Admin dashboard ──────────────────────────────────────────────────

function AdminDashboard() {
  const { data: dashboardData, isLoading: loadingDashboard } = useQuery({
    queryKey: ['conformity-dashboard'],
    queryFn: () => api.get('/conformity/dashboard').then(r => r.data),
    staleTime: 5 * 60_000, // 5 min
  });
  const kpis = dashboardData?.kpis ?? null;
  const sites: SiteItem[] = dashboardData?.sites ?? [];

  const { data: defsData, isLoading: loadingDefs } = useQuery({
    queryKey: ['test-definitions'],
    queryFn: () => api.get('/tests/definitions').then(r => r.data),
    staleTime: 10 * 60_000, // 10 min
  });
  const definitions: TestDefinitionItem[] = defsData?.definitions ?? [];

  const loading = loadingDashboard || loadingDefs;

  if (loading) {
    return <DashboardSkeleton />;
  }

  const totalOverdue = sites.reduce((a, s) => a + s.stats.overdue, 0);
  const totalPending = sites.reduce((a, s) => a + s.stats.pending, 0);

  return (
    <>
      {/* KPI row — dark metric cards */}
      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-picoty-red">{kpis.totalSites}</p>
            <p className="text-xs text-white/60 mt-1">Sites</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className={`text-4xl font-bold ${kpis.conformityRate >= 80 ? 'text-status-ok' : kpis.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'}`}>
              {kpis.conformityRate}%
            </p>
            <p className="text-xs text-white/60 mt-1">Conformite</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-status-nok">{kpis.overdueCount}</p>
            <p className="text-xs text-white/60 mt-1">En retard</p>
          </div>
          <div className="bg-surface-card rounded-[20px] p-5 text-center">
            <p className="text-4xl font-bold text-status-pending">{kpis.nonConformCount}</p>
            <p className="text-xs text-white/60 mt-1">Non conformes</p>
          </div>
        </div>
      )}

      {/* 2-column layout like Mytasky */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* LEFT: Situation globale — dark card */}
        <div className="bg-surface-card rounded-[20px] p-5 space-y-4">
          <h2 className="font-semibold text-white">Situation globale</h2>

          {totalOverdue > 0 && (
            <div className="flex items-center gap-3 bg-status-nok/10 rounded-xl px-4 py-3">
              <AlertTriangle className="w-5 h-5 text-status-nok shrink-0" />
              <span className="text-status-nok font-semibold text-sm">{totalOverdue} tests en retard</span>
            </div>
          )}

          <div className="flex items-center gap-3 bg-status-pending/10 rounded-xl px-4 py-3">
            <Clock className="w-5 h-5 text-status-pending shrink-0" />
            <span className="text-status-pending font-semibold text-sm">{totalPending} tests en attente</span>
          </div>

          {kpis && (
            <div className="flex items-center gap-4 pt-2">
              <DonutChart pct={kpis.conformityRate} />
              <p className="text-sm text-white/60">Taux de conformite global</p>
            </div>
          )}
        </div>

        {/* RIGHT: Tasks list — dark card */}
        <div className="bg-surface-card rounded-[20px] text-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold text-white">Bibliotheque de taches</h2>
              <Badge variant="secondary" className="bg-white/10 text-white/60 text-[10px]">
                {definitions.length}
              </Badge>
            </div>
            <Link to="/conformity" className="text-sm font-medium text-picoty-red hover:underline">Tout voir</Link>
          </div>
          <Separator className="bg-white/10" />
          <div className="divide-y divide-white/10">
            {definitions.slice(0, 5).map((def) => (
              <div key={def.id} className="flex items-center gap-3 px-5 py-3.5 hover:bg-white/5 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-picoty-red/10 flex items-center justify-center shrink-0">
                  <ClipboardList className="w-4 h-4 text-picoty-red" />
                </div>
                <span className="text-sm text-white font-medium truncate flex-1">{def.name}</span>
                <ChevronRight className="w-4 h-4 text-white/40" />
              </div>
            ))}
            {definitions.length === 0 && (
              <p className="text-sm text-white/60 text-center py-8">Aucune tache configuree</p>
            )}
          </div>
        </div>
      </div>

      {/* Shortcuts row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link to="/documents" className="bg-picoty-red rounded-[20px] p-6 text-white hover:bg-picoty-red/90 transition-colors">
          <FolderOpen className="w-8 h-8 opacity-80 mb-3" />
          <p className="font-bold text-lg">Classeur ICPE</p>
          <p className="text-sm opacity-80">Documents reglementaires</p>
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

      {/* Sites grid */}
      {sites.length > 0 && <SitesGrid sites={sites} />}
    </>
  );
}

// ─── User (station manager) dashboard ─────────────────────────────────

interface UserDashboardProps {
  userSites: { id: string; name: string; region: string | null }[];
}

function UserDashboard({ userSites }: UserDashboardProps) {
  const { data: testsData, isLoading: loading } = useQuery({
    queryKey: ['my-tests'],
    queryFn: () => api.get('/tests/my-tests').then(r => r.data),
    staleTime: 30_000, // 30s
  });
  const tests: TestAssignment[] = testsData?.tests ?? [];

  if (loading) {
    return <CardListSkeleton count={5} />;
  }

  const overdue = tests.filter((t) => t.status === 'overdue');
  const pending = tests.filter((t) => t.status === 'pending');
  const nextTest = overdue[0] ?? pending[0];
  const defaultSiteId = userSites.length === 1 ? userSites[0].id : undefined;

  const daysUntil = (dateStr: string) => {
    const diff = Math.ceil((new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diff < 0) return `${Math.abs(diff)}j de retard`;
    if (diff === 0) return "Aujourd'hui";
    if (diff === 1) return 'Demain';
    return `Dans ${diff}j`;
  };

  return (
    <>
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
                {daysUntil(nextTest.dueDate)}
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
          <p className="text-xs text-white/60 mt-1">A faire</p>
        </div>
        <div className="bg-surface-card rounded-[20px] p-4 text-center">
          <p className="text-3xl font-bold text-status-ok">0</p>
          <p className="text-xs text-white/60 mt-1">Fait ce mois</p>
        </div>
      </div>

      {/* Tasks list — dark card */}
      {tests.length > 0 && (
        <div className="bg-surface-card rounded-[20px] text-white overflow-hidden">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <h2 className="font-semibold text-white">A realiser</h2>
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
                      {daysUntil(test.dueDate)}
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
          <p className="text-lg font-semibold text-status-ok">Tout est a jour !</p>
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

// ─── Sites grid with search ──────────────────────────────────────────

function SitesGrid({ sites }: { sites: SiteItem[] }) {
  const [search, setSearch] = useState('');
  const filtered = search
    ? sites.filter((s) =>
        s.name.toLowerCase().includes(search.toLowerCase()) ||
        (s.region ?? '').toLowerCase().includes(search.toLowerCase())
      )
    : sites;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold text-white shrink-0">Mes sites</h2>
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher..."
            className="w-full pl-9 pr-3 py-2 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          />
        </div>
        <Link to="/sites" className="text-sm font-medium text-picoty-red hover:underline flex items-center gap-1 shrink-0">
          Tout voir <ChevronRight className="w-4 h-4" />
        </Link>
      </div>

      {filtered.length === 0 ? (
        <p className="text-sm text-white/60 text-center py-6">Aucun site trouve</p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {filtered.map((site) => (
            <Link
              key={site.id}
              to={`/documents/${site.id}`}
              className="bg-surface-card rounded-xl p-3 hover:bg-white/5 transition-colors border border-white/5 group"
            >
              <div className="flex items-center gap-2 mb-2">
                <div className={`w-2 h-2 rounded-full shrink-0 ${
                  site.globalStatus === 'ok' ? 'bg-status-ok' : site.globalStatus === 'nok' ? 'bg-status-nok' : 'bg-status-pending'
                }`} />
                <p className="text-sm font-medium text-white truncate">{site.name}</p>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-white/40 truncate">{site.region}</span>
                <span className={`text-sm font-bold ${
                  site.conformityRate >= 80 ? 'text-status-ok' : site.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'
                }`}>{site.conformityRate}%</span>
              </div>
            </Link>
          ))}
        </div>
      )}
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
