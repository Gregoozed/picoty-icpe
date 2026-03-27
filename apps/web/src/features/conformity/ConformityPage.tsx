import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileSpreadsheet } from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { api } from '../../lib/api';
import { ConformitySkeleton } from '../../components/ui/PageSkeletons';
import { StatusCard, type SiteEntity, type SiteConformity, type KPIs, type ChartPoint, type Tab } from './conformity-utils';
import { KpiCards } from './KpiCards';
import { SitesTable } from './SitesTable';
import { MonthlyBarChart, StatusDonut, EntityBarChart, SiteBarChart } from './ConformityCharts';
import { ExportSection } from './ExportSection';

const TAB_CLS = "rounded-xl px-4 py-2 text-sm data-[state=active]:bg-picoty-red data-[state=active]:text-white data-[state=active]:shadow-none text-white/50 hover:text-white/70 transition-colors";

const ChartLegend = () => (
  <div className="flex items-center gap-3">
    <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-ok inline-block" /> Conformes</span>
    <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-nok inline-block" /> Non conf.</span>
    <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-pending inline-block" /> En attente</span>
    <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-white/20 inline-block" /> En retard</span>
  </div>
);

export function ConformityPage() {
  const [activeTab, setActiveTab] = useState<Tab>('synthese');
  const [sitePage, setSitePage] = useState(1);
  const [siteSearch, setSiteSearch] = useState('');
  const [period, setPeriod] = useState('all');
  const [filterEntityId, setFilterEntityId] = useState<string | null>(null);
  const [filterSiteId, setFilterSiteId] = useState<string | null>(null);
  const now = new Date();
  const [reportMonth, setReportMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [reportEntityId, setReportEntityId] = useState('');

  const { data: dashboardData, isLoading: loadingDash } = useQuery({
    queryKey: ['conformity-dashboard', period],
    queryFn: () => api.get(`/conformity/dashboard${period !== 'all' ? `?period=${period}` : ''}`).then(r => r.data),
    staleTime: 5 * 60_000,
  });
  const kpis: KPIs | null = dashboardData?.kpis ?? null;
  const sites: SiteConformity[] = dashboardData?.sites ?? [];

  const { data: statsData, isLoading: loadingStats } = useQuery({
    queryKey: ['conformity-stats', filterEntityId, filterSiteId],
    queryFn: () => {
      const params = new URLSearchParams({ months: '12' });
      if (filterSiteId) params.set('siteId', filterSiteId);
      else if (filterEntityId) params.set('entityId', filterEntityId);
      return api.get(`/conformity/stats?${params}`).then(r => r.data);
    },
    staleTime: 5 * 60_000,
  });
  const chartData: ChartPoint[] = statsData?.chartData ?? [];

  const loading = loadingDash || loadingStats;

  const evolutionData = useMemo(() => chartData.map(d => {
    const done = d.ok + d.nok;
    const conformityPct = done > 0 ? Math.round((d.ok / done) * 100) : 0;
    const completionPct = d.total > 0 ? Math.round((d.completed / d.total) * 100) : 0;
    return { month: d.month, conformityPct, completionPct };
  }), [chartData]);

  const entitySynthesis = useMemo(() => {
    const map = new Map<string, { entity: SiteEntity | null; total: number; ok: number; nok: number; pending: number; overdue: number; siteCount: number }>();
    for (const s of sites) {
      const key = s.entity?.id ?? 'none';
      if (!map.has(key)) map.set(key, { entity: s.entity, total: 0, ok: 0, nok: 0, pending: 0, overdue: 0, siteCount: 0 });
      const e = map.get(key)!;
      e.total += s.stats.total;
      e.ok += s.stats.ok;
      e.nok += s.stats.nok;
      e.pending += s.stats.pending;
      e.overdue += s.stats.overdue;
      e.siteCount++;
    }
    return Array.from(map.values()).sort((a, b) => (a.entity?.name ?? 'ZZZ').localeCompare(b.entity?.name ?? 'ZZZ'));
  }, [sites]);

  const filteredSites = useMemo(() =>
    filterEntityId ? sites.filter((s) => s.entity?.id === filterEntityId) : sites,
  [sites, filterEntityId]);

  const kpiSites = useMemo(() =>
    filterSiteId ? filteredSites.filter((s) => s.id === filterSiteId) : filteredSites,
  [filteredSites, filterSiteId]);

  const activeKpis = useMemo((): KPIs | null => {
    if (!kpis) return null;
    if (!filterEntityId && !filterSiteId) return kpis;
    const totalTests = kpiSites.reduce((a, s) => a + s.stats.total, 0);
    const totalOk = kpiSites.reduce((a, s) => a + s.stats.ok, 0);
    const totalNok = kpiSites.reduce((a, s) => a + s.stats.nok, 0);
    const totalOverdue = kpiSites.reduce((a, s) => a + s.stats.overdue, 0);
    return {
      totalSites: kpiSites.length,
      totalTests,
      completedCount: totalOk + totalNok,
      conformityRate: totalTests > 0 ? Math.round((totalOk / totalTests) * 100) : 0,
      overdueCount: totalOverdue,
      nonConformCount: totalNok,
    };
  }, [kpis, filterEntityId, filterSiteId, kpiSites]);

  const activePendingCount = kpiSites.reduce((a, s) => a + s.stats.pending, 0);
  const completionRate = activeKpis
    ? activeKpis.totalTests > 0
      ? Math.round(((activeKpis.totalTests - activeKpis.overdueCount - activePendingCount) / activeKpis.totalTests) * 100)
      : 0
    : 0;

  const pendingCount = activePendingCount;
  const okCount = activeKpis ? activeKpis.totalTests - activeKpis.nonConformCount - activeKpis.overdueCount - pendingCount : 0;

  const sitesByStatus = useMemo(() => {
    const ok = kpiSites.filter(s => s.globalStatus === 'ok').length;
    const nok = kpiSites.filter(s => s.globalStatus === 'nok').length;
    const pending = kpiSites.filter(s => s.globalStatus === 'pending').length;
    return { ok, nok, pending };
  }, [kpiSites]);

  const { data: reportData } = useQuery({
    queryKey: ['conformity-monthly-report', reportMonth, reportEntityId],
    queryFn: () => api.get(`/conformity/monthly-report?month=${reportMonth}${reportEntityId ? `&entityId=${reportEntityId}` : ''}`).then(r => r.data),
    staleTime: 5 * 60_000,
    enabled: activeTab === 'export',
  });

  if (loading) {
    return <ConformitySkeleton />;
  }

  return (
    <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as Tab); setSitePage(1); }} className="space-y-6">
      {/* Header */}
      <h1 className="text-2xl font-bold text-white">Tableau de conformite</h1>

      <TabsList className="bg-surface-card/50 border border-white/5 rounded-2xl w-fit gap-1 p-1 h-auto">
        <TabsTrigger value="synthese" className={TAB_CLS}>Synthese</TabsTrigger>
        <TabsTrigger value="sites" className={TAB_CLS}>Sites</TabsTrigger>
        <TabsTrigger value="analyse" className={TAB_CLS}>Analyse</TabsTrigger>
        <TabsTrigger value="export" className={TAB_CLS}><FileSpreadsheet className="w-4 h-4 mr-1.5" />Export</TabsTrigger>
      </TabsList>

      {/* ─── KPI Hero ─── */}
      {activeKpis && activeTab !== 'export' && (
        <KpiCards
          activeKpis={activeKpis}
          completionRate={completionRate}
          okCount={okCount}
          pendingCount={pendingCount}
        />
      )}

      {/* Filters — shared across all tabs (except export) */}
      {activeTab !== 'export' && (
        <div className="flex items-center gap-3 flex-wrap">
          {/* Period dropdown */}
          <select
            value={period}
            onChange={(e) => { setPeriod(e.target.value); setSitePage(1); }}
            className="px-3 py-1.5 rounded-xl text-xs font-medium bg-surface-card border border-white/10 text-white appearance-none cursor-pointer hover:border-white/20 transition-colors focus:outline-none focus:border-picoty-red/50 pr-7"
            style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.4)' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center' }}
          >
            <option value="all">Toutes les periodes</option>
            <option value="7d">7 derniers jours</option>
            <option value="30d">30 derniers jours</option>
            <option value="3m">3 derniers mois</option>
            <option value="6m">6 derniers mois</option>
            <option value="12m">12 derniers mois</option>
          </select>

          {/* Separator */}
          {entitySynthesis.length > 1 && (
            <div className="w-px h-5 bg-white/10" />
          )}

          {/* Entity filter chips */}
          {entitySynthesis.length > 1 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => { setFilterEntityId(null); setFilterSiteId(null); setSitePage(1); }}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${!filterEntityId ? 'bg-picoty-red text-white' : 'bg-white/5 text-white/50 hover:text-white/70'}`}
              >
                Toutes les entites
              </button>
              {entitySynthesis.map((es) => {
                const entityId = es.entity?.id ?? 'none';
                return (
                  <button
                    key={entityId}
                    type="button"
                    onClick={() => { setFilterEntityId(filterEntityId === entityId ? null : entityId); setFilterSiteId(null); setSitePage(1); }}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${filterEntityId === entityId ? 'bg-picoty-red text-white' : 'bg-white/5 text-white/50 hover:text-white/70'}`}
                  >
                    {es.entity?.name ?? 'Sans entite'} ({es.siteCount})
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ─── Tab: Synthese ─── */}
      <TabsContent value="synthese" className="space-y-6 mt-0">
        <div className="grid grid-cols-3 gap-3">
          <StatusCard label="Sites conformes" count={sitesByStatus.ok} total={filteredSites.length} color="bg-status-ok" />
          <StatusCard label="Non conformes" count={sitesByStatus.nok} total={filteredSites.length} color="bg-status-nok" />
          <StatusCard label="En attente" count={sitesByStatus.pending} total={filteredSites.length} color="bg-status-pending" />
        </div>

        {chartData.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Evolution mensuelle</h3>
              <ChartLegend />
            </div>
            <MonthlyBarChart data={chartData} />
          </Card>
        )}
      </TabsContent>

      {/* ─── Tab: Sites ─── */}
      <TabsContent value="sites" className="space-y-3 mt-0">
        <SitesTable
          sites={sites}
          filteredSites={filteredSites}
          siteSearch={siteSearch}
          setSiteSearch={setSiteSearch}
          sitePage={sitePage}
          setSitePage={setSitePage}
          filterSiteId={filterSiteId}
          setFilterSiteId={setFilterSiteId}
        />
      </TabsContent>

      {/* ─── Tab: Analyse ─── */}
      <TabsContent value="analyse" className="space-y-4 mt-0">
        {chartData.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Evolution mensuelle</h3>
              <ChartLegend />
            </div>
            <MonthlyBarChart data={chartData} />
          </Card>
        )}

        {activeKpis && activeKpis.totalTests > 0 && (
          <Card>
            <h3 className="font-semibold text-white mb-4">Repartition des statuts</h3>
            <StatusDonut ok={okCount} nok={activeKpis.nonConformCount} pending={pendingCount} overdue={activeKpis.overdueCount} />
          </Card>
        )}

        {entitySynthesis.length > 0 && (
          <Card>
            <h3 className="font-semibold text-white mb-4">Conformite par entite</h3>
            <EntityBarChart data={entitySynthesis} />
          </Card>
        )}

        <Card>
          <h3 className="font-semibold text-white mb-4">
            Conformite par site
            {(() => {
              const selected = filterEntityId && entitySynthesis.find((e) => e.entity?.id === filterEntityId);
              return selected ? ` — ${selected.entity!.name}` : ` (${filteredSites.length} sites)`;
            })()}
          </h3>
          <SiteBarChart sites={filteredSites} />
        </Card>
      </TabsContent>

      {/* ─── Tab: Export ─── */}
      <TabsContent value="export" className="space-y-4 mt-0">
        <ExportSection
          sites={sites}
          kpis={kpis}
          completionRate={completionRate}
          pendingCount={pendingCount}
          okCount={okCount}
          sitesByStatus={sitesByStatus}
          chartData={chartData}
          evolutionData={evolutionData}
          entitySynthesis={entitySynthesis}
          reportData={reportData}
          reportMonth={reportMonth}
          setReportMonth={setReportMonth}
          reportEntityId={reportEntityId}
          setReportEntityId={setReportEntityId}
        />
      </TabsContent>
    </Tabs>
  );
}
