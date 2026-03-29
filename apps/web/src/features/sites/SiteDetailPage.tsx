import { useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft, MapPin, Fuel, Users, FolderOpen, Image, AlertTriangle,
  ClipboardCheck, Wrench, Camera, CalendarDays,
} from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { api } from '../../lib/api';
import { Loader2 } from 'lucide-react';
import { ROLE_LABELS } from '../../types/constants';

// ─── Types ──────────────────────────────────────────────────────────

interface Equipment {
  id: string;
  label: string;
  type: string;
  dhycaId: string;
  characteristics: Record<string, unknown>;
}

interface TestAssignment {
  id: string;
  status: string;
  dueDate: string;
  completedAt: string | null;
  controlDate: string | null;
  isConform: boolean | null;
  testDefinition: { name: string; frequency: string };
}

interface SiteUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  UserSite: { role: string };
}

interface SiteDetail {
  id: string;
  name: string;
  address: string | null;
  region: string | null;
  operatingMode: string;
  energyTypes: string[];
  applicableRubriques: string[];
  equipments: Equipment[];
  testAssignments: TestAssignment[];
  users: SiteUser[];
}

const EQUIP_LABELS: Record<string, string> = {
  cuve_enterree_double_paroi: 'Cuve enterrée double paroi',
  cuve_enterree_simple_fosse: 'Cuve enterrée simple fosse',
  tuyauterie_double_enveloppe: 'Tuyauterie double enveloppe',
  flexible_gpl: 'Flexible GPL',
};

// ─── Component ──────────────────────────────────────────────────────

export function SiteDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data, isLoading } = useQuery({
    queryKey: ['site-detail', id],
    queryFn: () => api.get(`/sites/${id}`).then(r => r.data),
    staleTime: 60_000,
    enabled: !!id,
  });

  const site: SiteDetail | null = data?.site ?? null;

  // Derived stats
  const stats = useMemo(() => {
    if (!site) return null;
    const tests = site.testAssignments;
    const total = tests.length;
    const ok = tests.filter(t => t.status === 'completed_ok').length;
    const nok = tests.filter(t => t.status === 'completed_nok').length;
    const overdue = tests.filter(t => t.status === 'overdue').length;
    const pending = tests.filter(t => t.status === 'pending').length;
    const pendingReview = tests.filter(t => t.status === 'pending_review').length;
    const done = ok + nok;
    const conformityRate = done > 0 ? Math.round((ok / done) * 100) : 0;
    const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;
    return { total, ok, nok, overdue, pending, pendingReview, conformityRate, completionRate };
  }, [site]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-picoty-red" />
      </div>
    );
  }

  if (!site) {
    return (
      <div className="text-center py-20">
        <p className="text-white/60">Site introuvable</p>
        <Link to="/sites" className="text-picoty-red text-sm hover:underline mt-2 inline-block">Retour aux sites</Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back + header */}
      <div className="space-y-3">
        <nav className="flex items-center gap-1.5 text-sm">
          <Link to="/sites" className="text-white/40 hover:text-white transition-colors">Sites</Link>
          <ChevronLeft className="w-3.5 h-3.5 text-white/20 rotate-180" />
          <span className="text-white truncate max-w-[200px]">{site.name}</span>
        </nav>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white truncate">{site.name}</h1>
            {site.address && (
              <p className="text-sm text-white/40 flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" /> {site.address}
              </p>
            )}
          </div>
          {site.region && (
            <span className="text-xs font-medium text-white/40 bg-white/5 px-2.5 py-1 rounded-full shrink-0">{site.region}</span>
          )}
        </div>
        {/* Tags */}
        <div className="flex flex-wrap gap-1.5">
          {site.energyTypes.map(e => (
            <span key={e} className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/5 rounded text-[11px] font-medium text-white/60">
              <Fuel className="w-3 h-3" /> {e}
            </span>
          ))}
          {site.operatingMode === '24h' && (
            <span className="px-2 py-0.5 bg-status-pending/10 rounded text-[11px] font-medium text-status-pending">24h/24</span>
          )}
          {site.applicableRubriques.map(r => (
            <span key={r} className="px-2 py-0.5 bg-picoty-red/10 rounded text-[11px] font-medium text-picoty-red">Rubrique {r}</span>
          ))}
        </div>
      </div>

      {/* KPI strip */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KpiCard icon={<RingGauge value={stats.conformityRate} color={stats.conformityRate >= 80 ? '#22C55E' : stats.conformityRate >= 50 ? '#F59E0B' : '#EF4444'} />} label="Conformité" value={`${stats.conformityRate}%`} valueColor={stats.conformityRate >= 80 ? 'text-status-ok' : stats.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'} />
          <KpiCard icon={<RingGauge value={stats.completionRate} color="#C8102E" />} label="Complétion" value={`${stats.completionRate}%`} valueColor="text-white" />
          <KpiCard icon={<AlertTriangle className="w-5 h-5 text-status-nok" />} label="En retard" value={String(stats.overdue)} valueColor={stats.overdue > 0 ? 'text-status-nok' : 'text-white/40'} />
          <KpiCard icon={<ClipboardCheck className="w-5 h-5 text-white/40" />} label="Tests" value={`${stats.ok + stats.nok} / ${stats.total}`} valueColor="text-white" />
        </div>
      )}

      {/* Tabs */}
      <Tabs defaultValue="synthese" className="space-y-4">
        <TabsList className="bg-surface-card/50 border border-white/5 rounded-2xl w-fit gap-1 p-1 h-auto">
          <TabTrigger value="synthese" icon={<ClipboardCheck className="w-4 h-4" />} label="Synthese" />
          <TabTrigger value="programme" icon={<CalendarDays className="w-4 h-4" />} label="Programme annuel" />
          <TabTrigger value="equipements" icon={<Wrench className="w-4 h-4" />} label="Equipements" />
          <TabTrigger value="documents" icon={<FolderOpen className="w-4 h-4" />} label="Classeur ICPE" />
          <TabTrigger value="equipe" icon={<Users className="w-4 h-4" />} label={`Equipe (${site.users.length})`} />
          <TabTrigger value="galerie" icon={<Camera className="w-4 h-4" />} label="Galerie" />
        </TabsList>

        {/* ─── Synthese ─── */}
        <TabsContent value="synthese" className="space-y-4 mt-0">
          {/* Test status breakdown */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <MiniStat label="Conformes" value={stats.ok} color="text-status-ok" />
              <MiniStat label="Non conf." value={stats.nok} color="text-status-nok" />
              <MiniStat label="En retard" value={stats.overdue} color="text-status-nok" />
              <MiniStat label="A valider" value={stats.pendingReview} color="text-blue-400" />
              <MiniStat label="En attente" value={stats.pending} color="text-status-pending" />
            </div>
          )}

          {/* Recent tests */}
          <div className="space-y-1.5">
            <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Tests recents</h3>
            {site.testAssignments.length === 0 ? (
              <p className="text-sm text-white/40 py-4 text-center">Aucun test</p>
            ) : (
              <div className="space-y-1">
                {site.testAssignments.slice(0, 15).map(test => (
                  <div key={test.id} className="flex items-center gap-3 px-3 py-2 rounded-lg bg-surface-card border border-white/5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-white truncate">{test.testDefinition.name}</p>
                      <p className="text-[11px] text-white/40">
                        {test.controlDate
                          ? new Date(test.controlDate).toLocaleDateString('fr-FR')
                          : `Echeance ${new Date(test.dueDate).toLocaleDateString('fr-FR')}`}
                      </p>
                    </div>
                    <FrequencyBadge frequency={test.testDefinition.frequency} />
                    <StatusBadge status={test.status} />
                  </div>
                ))}
              </div>
            )}
            {site.testAssignments.length > 15 && (
              <p className="text-xs text-white/40 text-center pt-1">+ {site.testAssignments.length - 15} autres tests</p>
            )}
          </div>
        </TabsContent>

        {/* ─── Programme annuel ─── */}
        <TabsContent value="programme" className="space-y-4 mt-0">
          <AnnualProgram tests={site.testAssignments} />
        </TabsContent>

        {/* ─── Equipements ─── */}
        <TabsContent value="equipements" className="space-y-3 mt-0">
          {site.equipments.length === 0 ? (
            <p className="text-sm text-white/40 text-center py-8">Aucun equipement enregistre</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {site.equipments.map(eq => (
                <div key={eq.id} className="bg-surface-card rounded-xl p-3.5 border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <Wrench className="w-4 h-4 text-white/30 shrink-0" />
                    <p className="text-sm font-medium text-white truncate">{eq.label}</p>
                  </div>
                  <p className="text-[11px] text-white/40">{EQUIP_LABELS[eq.type] ?? eq.type}</p>
                  {eq.characteristics && typeof eq.characteristics === 'object' && (
                    <div className="flex flex-wrap gap-1.5">
                      {Object.entries(eq.characteristics as Record<string, unknown>).map(([k, v]) => (
                        <span key={k} className="px-1.5 py-0.5 bg-white/5 rounded text-[10px] text-white/50">
                          {k}: {String(v)}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ─── Classeur ICPE ─── */}
        <TabsContent value="documents" className="mt-0">
          <div className="bg-surface-card rounded-xl p-6 border border-white/5 text-center space-y-3">
            <FolderOpen className="w-10 h-10 text-white/20 mx-auto" />
            <p className="text-sm text-white/60">Accedez au classeur ICPE complet de ce site</p>
            <Link
              to={`/documents/${site.id}`}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-picoty-red text-white text-sm font-medium hover:bg-picoty-red-dark transition-colors"
            >
              <FolderOpen className="w-4 h-4" />
              Ouvrir le classeur
            </Link>
          </div>
        </TabsContent>

        {/* ─── Equipe ─── */}
        <TabsContent value="equipe" className="space-y-2 mt-0">
          {site.users.length === 0 ? (
            <p className="text-sm text-white/40 text-center py-8">Aucun utilisateur affilie</p>
          ) : (
            <div className="space-y-1">
              {site.users.map(user => (
                <div key={user.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-surface-card border border-white/5">
                  <div className="w-8 h-8 rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
                    <span className="text-picoty-red font-bold text-xs">{user.name.charAt(0).toUpperCase()}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-white truncate">{user.name}</p>
                    <p className="text-[11px] text-white/40 truncate">{user.email}</p>
                  </div>
                  <span className="text-[11px] text-white/40 shrink-0">{ROLE_LABELS[user.role] ?? user.role}</span>
                  {!user.isActive && (
                    <span className="w-2 h-2 rounded-full bg-white/20 shrink-0" title="Inactif" />
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ─── Galerie ─── */}
        <TabsContent value="galerie" className="mt-0">
          <div className="bg-surface-card rounded-xl p-8 border border-white/5 text-center space-y-3">
            <Image className="w-10 h-10 text-white/20 mx-auto" />
            <p className="text-sm text-white/60">Galerie photos du site</p>
            <p className="text-xs text-white/30">Les photos issues des tests non conformes et les visuels du site apparaitront ici.</p>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────

function TabTrigger({ value, icon, label }: { value: string; icon: React.ReactNode; label: string }) {
  return (
    <TabsTrigger value={value} className="rounded-xl px-3 py-2 text-sm data-[state=active]:bg-picoty-red data-[state=active]:text-white data-[state=active]:shadow-none text-white/50 hover:text-white/70 transition-colors flex items-center gap-1.5">
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </TabsTrigger>
  );
}

function KpiCard({ icon, label, value, valueColor }: { icon: React.ReactNode; label: string; value: string; valueColor: string }) {
  return (
    <div className="bg-surface-card rounded-xl p-3.5 flex items-center gap-3 border border-white/5">
      <div className="shrink-0">{icon}</div>
      <div>
        <p className={`text-lg font-bold ${valueColor}`}>{value}</p>
        <p className="text-[11px] text-white/50">{label}</p>
      </div>
    </div>
  );
}

function MiniStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="bg-surface-card rounded-xl px-3 py-2.5 text-center border border-white/5">
      <p className={`text-base font-bold ${color}`}>{value}</p>
      <p className="text-[10px] text-white/40">{label}</p>
    </div>
  );
}

const FREQ_LABELS: Record<string, string> = {
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
  quarterly: 'Trimestriel',
  annual: 'Annuel',
};

const FREQ_ORDER: Record<string, number> = { weekly: 0, monthly: 1, quarterly: 2, annual: 3 };

const MONTH_NAMES = ['Jan', 'Fev', 'Mar', 'Avr', 'Mai', 'Jun', 'Jul', 'Aou', 'Sep', 'Oct', 'Nov', 'Dec'];

function AnnualProgram({ tests }: { tests: TestAssignment[] }) {
  const currentYear = new Date().getFullYear();

  // Extract unique test definitions from assignments
  const defMap = new Map<string, { name: string; frequency: string; tests: TestAssignment[] }>();
  for (const t of tests) {
    const key = t.testDefinition.name + '|' + t.testDefinition.frequency;
    if (!defMap.has(key)) {
      defMap.set(key, { name: t.testDefinition.name, frequency: t.testDefinition.frequency, tests: [] });
    }
    defMap.get(key)!.tests.push(t);
  }

  const definitions = Array.from(defMap.values()).sort(
    (a, b) => (FREQ_ORDER[a.frequency] ?? 9) - (FREQ_ORDER[b.frequency] ?? 9) || a.name.localeCompare(b.name),
  );

  if (definitions.length === 0) {
    return <p className="text-sm text-white/40 text-center py-8">Aucun test defini pour ce site</p>;
  }

  // For each definition, compute monthly status grid
  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-white/50 uppercase tracking-wider">Programme {currentYear}</h3>

      {/* Header row */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-white/40">
              <th className="text-left py-2 pr-4 font-medium w-[200px] min-w-[200px]">Test</th>
              <th className="text-left py-2 pr-3 font-medium w-[100px]">Periodicite</th>
              {MONTH_NAMES.map((m) => (
                <th key={m} className="text-center py-2 font-medium w-[52px]">{m}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {definitions.map((def) => {
              // Build month status: for each month, check if there's a test in that month
              const monthStatuses = MONTH_NAMES.map((_, mi) => {
                const monthTests = def.tests.filter((t) => {
                  const d = new Date(t.dueDate);
                  return d.getFullYear() === currentYear && d.getMonth() === mi;
                });
                if (monthTests.length === 0) return null;
                // Pick the most relevant status
                const hasNok = monthTests.some((t) => t.status === 'completed_nok');
                const hasOverdue = monthTests.some((t) => t.status === 'overdue');
                const hasOk = monthTests.some((t) => t.status === 'completed_ok');
                const hasPending = monthTests.some((t) => t.status === 'pending');
                if (hasNok) return 'completed_nok';
                if (hasOverdue) return 'overdue';
                if (hasOk) return 'completed_ok';
                if (hasPending) return 'pending';
                return 'pending';
              });

              return (
                <tr key={def.name + def.frequency} className="border-t border-white/5">
                  <td className="py-2.5 pr-4">
                    <p className="text-white text-sm truncate max-w-[200px]">{def.name}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="text-[11px] text-white/50">{FREQ_LABELS[def.frequency] ?? def.frequency}</span>
                  </td>
                  {monthStatuses.map((status, mi) => (
                    <td key={mi} className="py-2.5 text-center">
                      {status ? (
                        <span className={`inline-block w-3 h-3 rounded-full ${
                          status === 'completed_ok' ? 'bg-status-ok' :
                          status === 'completed_nok' ? 'bg-status-nok' :
                          status === 'overdue' ? 'bg-status-pending' :
                          'bg-white/20'
                        }`} title={
                          status === 'completed_ok' ? 'Conforme' :
                          status === 'completed_nok' ? 'Non conforme' :
                          status === 'overdue' ? 'En retard' : 'En attente'
                        } />
                      ) : (
                        <span className="inline-block w-3 h-0.5 rounded bg-white/10" />
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 pt-2">
        <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-2.5 rounded-full bg-status-ok inline-block" /> Conforme</span>
        <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-2.5 rounded-full bg-status-nok inline-block" /> Non conforme</span>
        <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-2.5 rounded-full bg-status-pending inline-block" /> En retard</span>
        <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-2.5 rounded-full bg-white/20 inline-block" /> En attente</span>
        <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-0.5 rounded bg-white/10 inline-block" /> Non prevu</span>
      </div>
    </div>
  );
}

function RingGauge({ value, color }: { value: number; color: string }) {
  const size = 44;
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(value, 100) / 100) * circ;
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={3} className="text-white/10" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={3} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={offset} style={{ transition: 'stroke-dashoffset 0.6s ease' }} />
    </svg>
  );
}
