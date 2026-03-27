import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, TrendingUp, AlertTriangle, CheckCircle2, Clock, XCircle, FileSpreadsheet, CalendarDays, BarChart3, Table2, Trophy, Check } from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MonthPicker } from '@/components/ui/MonthPicker';
import { api } from '../../lib/api';
import { ConformitySkeleton } from '../../components/ui/PageSkeletons';
import { Pagination } from '../../components/ui/Pagination';
import * as XLSX from 'xlsx';

interface SiteEntity {
  id: string;
  name: string;
  slug: string;
}

interface SiteConformity {
  id: string;
  name: string;
  region: string | null;
  entity: SiteEntity | null;
  globalStatus: 'ok' | 'nok' | 'pending';
  conformityRate: number;
  stats: { total: number; ok: number; nok: number; pending: number; overdue: number };
}

interface KPIs {
  totalSites: number;
  totalTests: number;
  completedCount: number;
  conformityRate: number;
  overdueCount: number;
  nonConformCount: number;
}

interface ChartPoint {
  month: string;
  completed: number;
  total: number;
  ok: number;
  nok: number;
  overdue: number;
  pending: number;
}

type Tab = 'synthese' | 'sites' | 'analyse' | 'export';

const SITES_PER_PAGE = 20;

const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Avr', '05': 'Mai', '06': 'Juin',
  '07': 'Juil', '08': 'Aou', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};


export function ConformityPage() {
  const [activeTab, setActiveTab] = useState<Tab>('synthese');
  const [sitePage, setSitePage] = useState(1);
  const [siteSearch, setSiteSearch] = useState('');
  const [period, setPeriod] = useState('all');

  // Export state
  const now = new Date();
  const [exportModal, setExportModal] = useState<string | null>(null); // report type id
  const [exportSiteIds, setExportSiteIds] = useState<Set<string>>(new Set());
  const [exportFromMonth, setExportFromMonth] = useState(`${now.getFullYear()}-01`);
  const [exportToMonth, setExportToMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [exportSheets, setExportSheets] = useState({ kpis: true, synthese: true, classement: true, evolution: true });

  // Filters — shared across tabs
  const [filterEntityId, setFilterEntityId] = useState<string | null>(null);
  const [filterSiteId, setFilterSiteId] = useState<string | null>(null);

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

  // Derive % conformity and % completion per month from chartData
  const evolutionData = useMemo(() => chartData.map(d => {
    const done = d.ok + d.nok; // tests with a result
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

  // KPIs recomputed from filteredSites when entity or site filter is active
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

  // Derived metrics — react to entity/site filter
  const activePendingCount = kpiSites.reduce((a, s) => a + s.stats.pending, 0);
  const completionRate = activeKpis
    ? activeKpis.totalTests > 0
      ? Math.round(((activeKpis.totalTests - activeKpis.overdueCount - activePendingCount) / activeKpis.totalTests) * 100)
      : 0
    : 0;

  const pendingCount = activePendingCount;
  const okCount = activeKpis ? activeKpis.totalTests - activeKpis.nonConformCount - activeKpis.overdueCount - pendingCount : 0;

  // Search & pagination over filteredSites
  const searchedSites = siteSearch
    ? filteredSites.filter((s) =>
        s.name.toLowerCase().includes(siteSearch.toLowerCase()) ||
        (s.region ?? '').toLowerCase().includes(siteSearch.toLowerCase())
      )
    : filteredSites;
  const paginatedSites = searchedSites.slice((sitePage - 1) * SITES_PER_PAGE, sitePage * SITES_PER_PAGE);
  const totalSitePages = Math.ceil(searchedSites.length / SITES_PER_PAGE);

  // Monthly report state
  const [reportMonth, setReportMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [reportEntityId, setReportEntityId] = useState('');

  const { data: reportData } = useQuery({
    queryKey: ['conformity-monthly-report', reportMonth, reportEntityId],
    queryFn: () => api.get(`/conformity/monthly-report?month=${reportMonth}${reportEntityId ? `&entityId=${reportEntityId}` : ''}`).then(r => r.data),
    staleTime: 5 * 60_000,
    enabled: activeTab === 'export' || exportModal === 'monthly',
  });

  // Sites by status for the breakdown — react to entity/site filter
  const sitesByStatus = useMemo(() => {
    const ok = kpiSites.filter(s => s.globalStatus === 'ok').length;
    const nok = kpiSites.filter(s => s.globalStatus === 'nok').length;
    const pending = kpiSites.filter(s => s.globalStatus === 'pending').length;
    return { ok, nok, pending };
  }, [kpiSites]);

  // Export — conformity report
  const handleExportConformity = () => {
    const selectedSites = exportSiteIds.size > 0
      ? sites.filter(s => exportSiteIds.has(s.id))
      : sites;

    const wb = XLSX.utils.book_new();

    if (exportSheets.kpis) {
      const kpiSheet = [
        { 'Indicateur': 'Nombre de sites', 'Valeur': kpis?.totalSites ?? 0, 'Unite': '' },
        { 'Indicateur': 'Tests planifies', 'Valeur': kpis?.totalTests ?? 0, 'Unite': '' },
        { 'Indicateur': 'Taux de conformite', 'Valeur': kpis?.conformityRate ?? 0, 'Unite': '%' },
        { 'Indicateur': 'Taux de completion', 'Valeur': completionRate, 'Unite': '%' },
        { 'Indicateur': 'Tests en retard', 'Valeur': kpis?.overdueCount ?? 0, 'Unite': '' },
        { 'Indicateur': 'Non conformites', 'Valeur': kpis?.nonConformCount ?? 0, 'Unite': '' },
        { 'Indicateur': 'Tests en attente', 'Valeur': pendingCount, 'Unite': '' },
        { 'Indicateur': 'Sites conformes', 'Valeur': sitesByStatus.ok, 'Unite': `/ ${sites.length}` },
        { 'Indicateur': 'Sites non conformes', 'Valeur': sitesByStatus.nok, 'Unite': `/ ${sites.length}` },
        { 'Indicateur': 'Periode', 'Valeur': `${exportFromMonth} a ${exportToMonth}`, 'Unite': '' },
      ];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiSheet), 'KPIs Globaux');
    }

    if (exportSheets.synthese) {
      const synthSheet = selectedSites.map(s => ({
        'Site': s.name,
        'Entite': s.entity?.name ?? '',
        'Region': s.region ?? '',
        'Statut global': s.globalStatus === 'ok' ? 'Conforme' : s.globalStatus === 'nok' ? 'Non conforme' : 'En attente',
        'Taux de conformite (%)': s.conformityRate,
        'Tests total': s.stats.total,
        'Conformes': s.stats.ok,
        'Non conformes': s.stats.nok,
        'En retard': s.stats.overdue,
        'En attente': s.stats.pending,
        'Taux de completion (%)': s.stats.total > 0 ? Math.round(((s.stats.ok + s.stats.nok) / s.stats.total) * 100) : 0,
      }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(synthSheet), 'Synthese par site');
    }

    if (exportSheets.classement) {
      const rankingSheet = [...selectedSites]
        .sort((a, b) => a.conformityRate - b.conformityRate)
        .map((s, i) => ({
          'Rang': i + 1,
          'Site': s.name,
          'Entite': s.entity?.name ?? '',
          'Region': s.region ?? '',
          'Conformite (%)': s.conformityRate,
          'Non conformes': s.stats.nok,
          'En retard': s.stats.overdue,
          'Alerte': s.conformityRate < 50 ? 'CRITIQUE' : s.conformityRate < 80 ? 'ATTENTION' : 'OK',
        }));
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rankingSheet), 'Classement');
    }

    if (exportSheets.evolution) {
      const evolutionSheet = chartData.map((d, i) => {
        const parts = d.month.split('-');
        const evo = evolutionData[i];
        return {
          'Mois': `${MONTH_LABELS[parts[1]!] ?? parts[1]} ${parts[0]}`,
          'Tests realises': d.completed,
          'Tests planifies': d.total,
          'Tests conformes': d.ok,
          'Tests non conformes': d.nok,
          'Taux de conformite (%)': evo?.conformityPct ?? 0,
          'Taux de completion (%)': evo?.completionPct ?? 0,
        };
      });
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(evolutionSheet), 'Evolution mensuelle');
    }

    XLSX.writeFile(wb, `conformite_picoty_${exportFromMonth}_${exportToMonth}.xlsx`);
    setExportModal(null);
  };

  // Export — monthly report
  const handleExportMonthly = () => {
    if (!reportData?.report) return;
    const rows: any[] = [];
    for (const group of reportData.report) {
      for (const s of group.sites) {
        rows.push({
          'Entite': group.entity?.name ?? 'Sans entite',
          'Site': s.name,
          'Region': s.region ?? '',
          'Tests prevus': s.planned,
          'Realises': s.done,
          'Conformes': s.ok,
          'Non conformes': s.nok,
          'En retard': s.overdue,
          'En attente': s.pending,
        });
      }
    }
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), 'Rapport mensuel');
    XLSX.writeFile(wb, `rapport_mensuel_${reportMonth}.xlsx`);
    setExportModal(null);
  };

  const toggleExportSite = (id: string) => {
    setExportSiteIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  if (loading) {
    return <ConformitySkeleton />;
  }

  return (
    <Tabs value={activeTab} onValueChange={(v) => { setActiveTab(v as Tab); setSitePage(1); }} className="space-y-6">
      {/* Header */}
      <h1 className="text-2xl font-bold text-white">Tableau de conformite</h1>

      {/* Tab navigation */}
      <TabsList className="bg-surface-card/50 border border-white/5 rounded-2xl w-fit gap-1 p-1 h-auto">
        <TabsTrigger value="synthese" className="rounded-xl px-4 py-2 text-sm data-[state=active]:bg-picoty-red data-[state=active]:text-white data-[state=active]:shadow-none text-white/50 hover:text-white/70 transition-colors">
          Synthese
        </TabsTrigger>
        <TabsTrigger value="sites" className="rounded-xl px-4 py-2 text-sm data-[state=active]:bg-picoty-red data-[state=active]:text-white data-[state=active]:shadow-none text-white/50 hover:text-white/70 transition-colors">
          Sites
        </TabsTrigger>
        <TabsTrigger value="analyse" className="rounded-xl px-4 py-2 text-sm data-[state=active]:bg-picoty-red data-[state=active]:text-white data-[state=active]:shadow-none text-white/50 hover:text-white/70 transition-colors">
          Analyse
        </TabsTrigger>
        <TabsTrigger value="export" className="rounded-xl px-4 py-2 text-sm data-[state=active]:bg-picoty-red data-[state=active]:text-white data-[state=active]:shadow-none text-white/50 hover:text-white/70 transition-colors">
          <FileSpreadsheet className="w-4 h-4 mr-1.5" />
          Export
        </TabsTrigger>
      </TabsList>

      {/* ─── KPI Hero ─── */}
      {activeKpis && activeTab !== 'export' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {/* Completion ring */}
          <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
            <RingGauge value={completionRate} size={52} color="#C8102E" />
            <div>
              <p className="text-lg font-bold text-white">{completionRate}%</p>
              <p className="text-[11px] text-white/50">Completion</p>
            </div>
          </div>

          {/* Conformity ring */}
          <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
            <RingGauge
              value={activeKpis.conformityRate}
              size={52}
              color={activeKpis.conformityRate >= 80 ? '#22C55E' : activeKpis.conformityRate >= 50 ? '#F59E0B' : '#EF4444'}
            />
            <div>
              <p className={`text-lg font-bold ${
                activeKpis.conformityRate >= 80 ? 'text-status-ok' : activeKpis.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'
              }`}>{activeKpis.conformityRate}%</p>
              <p className="text-[11px] text-white/50">Conformite</p>
            </div>
          </div>

          {/* Overdue */}
          <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
            <div className="w-[52px] h-[52px] rounded-full bg-status-pending/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-status-pending" />
            </div>
            <div>
              <p className="text-lg font-bold text-status-pending">{activeKpis.overdueCount}</p>
              <p className="text-[11px] text-white/50">En retard</p>
            </div>
          </div>

          {/* Sites */}
          <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
            <div className="w-[52px] h-[52px] rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
              <span className="text-picoty-red font-bold text-lg">{activeKpis.totalSites}</span>
            </div>
            <div>
              <p className="text-lg font-bold text-white">{activeKpis.totalSites}</p>
              <p className="text-[11px] text-white/50">Sites</p>
            </div>
          </div>
        </div>
      )}

      {/* Secondary metric strip */}
      {activeKpis && activeTab !== 'export' && (
        <div className="grid grid-cols-4 gap-2">
          <MetricChip icon={<CheckCircle2 className="w-3.5 h-3.5 text-status-ok" />} label="Conformes" value={okCount} color="text-status-ok" />
          <MetricChip icon={<XCircle className="w-3.5 h-3.5 text-status-nok" />} label="Non conf." value={activeKpis.nonConformCount} color="text-status-nok" />
          <MetricChip icon={<Clock className="w-3.5 h-3.5 text-status-pending" />} label="En attente" value={pendingCount} color="text-status-pending" />
          <MetricChip icon={<TrendingUp className="w-3.5 h-3.5 text-white/40" />} label="Total" value={activeKpis.totalTests} color="text-white" />
        </div>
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
        {/* Site status breakdown */}
        <div className="grid grid-cols-3 gap-3">
          <StatusCard label="Sites conformes" count={sitesByStatus.ok} total={filteredSites.length} color="bg-status-ok" />
          <StatusCard label="Non conformes" count={sitesByStatus.nok} total={filteredSites.length} color="bg-status-nok" />
          <StatusCard label="En attente" count={sitesByStatus.pending} total={filteredSites.length} color="bg-status-pending" />
        </div>

        {/* Chart */}
        {chartData.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Evolution mensuelle</h3>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-ok inline-block" /> Conformes</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-nok inline-block" /> Non conf.</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-pending inline-block" /> En attente</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-white/20 inline-block" /> En retard</span>
              </div>
            </div>
            <MonthlyBarChart data={chartData} />
          </Card>
        )}

      </TabsContent>

      {/* ─── Tab: Sites ─── */}
      <TabsContent value="sites" className="space-y-3 mt-0">
        {sites.length > 5 && (
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
            <input
              type="text"
              value={siteSearch}
              onChange={(e) => { setSiteSearch(e.target.value); setSitePage(1); }}
              placeholder="Rechercher un site..."
              className="w-full pl-9 pr-3 py-2 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
            />
          </div>
        )}
        {/* Selected site indicator */}
        {filterSiteId && (() => {
          const selected = filteredSites.find((s) => s.id === filterSiteId);
          return selected ? (
            <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-picoty-red/10 border border-picoty-red/20">
              <span className="text-xs text-picoty-red font-medium">Filtre actif : {selected.name}</span>
              <button type="button" onClick={() => setFilterSiteId(null)} className="text-xs text-white/50 hover:text-white ml-auto">Reinitialiser</button>
            </div>
          ) : null;
        })()}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {paginatedSites.map((site) => (
            <SiteDetailCard
              key={site.id}
              site={site}
              selected={filterSiteId === site.id}
              onClick={() => setFilterSiteId(filterSiteId === site.id ? null : site.id)}
            />
          ))}
        </div>
        {paginatedSites.length === 0 && (
          <p className="text-sm text-white/60 text-center py-4">Aucun site trouve</p>
        )}
        {totalSitePages > 1 && <Pagination page={sitePage} total={totalSitePages} onChange={setSitePage} />}
      </TabsContent>

      {/* ─── Tab: Analyse ─── */}
      <TabsContent value="analyse" className="space-y-4 mt-0">
        {/* Evolution mensuelle */}
        {chartData.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Evolution mensuelle</h3>
              <div className="flex items-center gap-3">
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-ok inline-block" /> Conformes</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-nok inline-block" /> Non conf.</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-status-pending inline-block" /> En attente</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2 h-2 rounded-sm bg-white/20 inline-block" /> En retard</span>
              </div>
            </div>
            <MonthlyBarChart data={chartData} />
          </Card>
        )}

        {/* Repartition des statuts — donut */}
        {activeKpis && activeKpis.totalTests > 0 && (
          <Card>
            <h3 className="font-semibold text-white mb-4">Repartition des statuts</h3>
            <StatusDonut ok={okCount} nok={activeKpis.nonConformCount} pending={pendingCount} overdue={activeKpis.overdueCount} />
          </Card>
        )}

        {/* Conformite par entite — barres horizontales */}
        {entitySynthesis.length > 0 && (
          <Card>
            <h3 className="font-semibold text-white mb-4">Conformite par entite</h3>
            <EntityBarChart data={entitySynthesis} />
          </Card>
        )}

        {/* Conformite par site — barres horizontales triées */}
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
        <p className="text-sm text-white/50">Selectionnez un rapport a generer, puis configurez les options avant de telecharger.</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Report 1: Conformity */}
          <ReportCard
            icon={<FileSpreadsheet className="w-5 h-5 text-picoty-red" />}
            iconBg="bg-picoty-red/10"
            title="Rapport de conformite"
            description="KPIs, synthese par site, classement et evolution mensuelle"
            tags={['Excel', 'Multi-onglets']}
            onClick={() => setExportModal('conformity')}
          />
          {/* Report 2: Monthly */}
          <ReportCard
            icon={<CalendarDays className="w-5 h-5 text-blue-400" />}
            iconBg="bg-blue-500/10"
            title="Rapport mensuel"
            description="Synthese par entite et par site pour un mois donne"
            tags={['Excel', 'Par mois']}
            onClick={() => setExportModal('monthly')}
          />
          {/* Report 3: Ranking */}
          <ReportCard
            icon={<Trophy className="w-5 h-5 text-amber-400" />}
            iconBg="bg-amber-500/10"
            title="Classement des sites"
            description="Sites tries par taux de conformite avec niveaux d'alerte"
            tags={['Excel', 'Classement']}
            onClick={() => setExportModal('ranking')}
          />
        </div>
      </TabsContent>

      {/* ─── Export Modals ─── */}
      <Dialog open={exportModal === 'conformity'} onOpenChange={(open) => !open && setExportModal(null)}>
        <DialogContent className="sm:max-w-lg bg-surface-card border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-picoty-red/10 flex items-center justify-center shrink-0">
                <FileSpreadsheet className="w-4 h-4 text-picoty-red" />
              </div>
              Rapport de conformite
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {/* Period */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Periode</label>
              <div className="flex items-center gap-2">
                <MonthPicker value={exportFromMonth} onChange={setExportFromMonth} className="flex-1" />
                <span className="text-white/30 text-sm">→</span>
                <MonthPicker value={exportToMonth} onChange={setExportToMonth} className="flex-1" />
              </div>
            </div>

            {/* Sheets toggle */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Contenu du rapport</label>
              <div className="grid grid-cols-2 gap-2">
                <SheetToggle icon={<BarChart3 className="w-3.5 h-3.5" />} label="KPIs globaux" checked={exportSheets.kpis} onChange={(v) => setExportSheets(s => ({ ...s, kpis: v }))} />
                <SheetToggle icon={<Table2 className="w-3.5 h-3.5" />} label="Synthese par site" checked={exportSheets.synthese} onChange={(v) => setExportSheets(s => ({ ...s, synthese: v }))} />
                <SheetToggle icon={<Trophy className="w-3.5 h-3.5" />} label="Classement" checked={exportSheets.classement} onChange={(v) => setExportSheets(s => ({ ...s, classement: v }))} />
                <SheetToggle icon={<TrendingUp className="w-3.5 h-3.5" />} label="Evolution mensuelle" checked={exportSheets.evolution} onChange={(v) => setExportSheets(s => ({ ...s, evolution: v }))} />
              </div>
            </div>

            {/* Sites filter */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-white/50 uppercase tracking-wider">
                  Sites ({exportSiteIds.size === 0 ? `tous — ${sites.length}` : exportSiteIds.size})
                </label>
                {exportSiteIds.size > 0 && (
                  <button type="button" onClick={() => setExportSiteIds(new Set())} className="text-[11px] text-picoty-red hover:underline">Reinitialiser</button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-36 overflow-y-auto pr-1">
                {sites.map((site) => {
                  const checked = exportSiteIds.size === 0 || exportSiteIds.has(site.id);
                  return (
                    <button key={site.id} type="button" onClick={() => toggleExportSite(site.id)}
                      className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs text-left transition-colors ${checked ? 'bg-white/5 text-white' : 'text-white/30 hover:text-white/50'}`}>
                      <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${checked ? 'bg-picoty-red border-picoty-red' : 'border-white/20'}`}>
                        {checked && <Check className="w-2.5 h-2.5 text-white" />}
                      </div>
                      <span className="truncate">{site.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Action */}
            <button type="button" onClick={handleExportConformity}
              disabled={!Object.values(exportSheets).some(Boolean)}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-picoty-red text-white font-semibold text-sm hover:bg-picoty-red/90 transition-colors disabled:opacity-40">
              <Download className="w-4 h-4" />
              Telecharger le rapport
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={exportModal === 'monthly'} onOpenChange={(open) => !open && setExportModal(null)}>
        <DialogContent className="sm:max-w-lg bg-surface-card border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                <CalendarDays className="w-4 h-4 text-blue-400" />
              </div>
              Rapport mensuel
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            <div className="space-y-2">
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Mois</label>
              <MonthPicker value={reportMonth} onChange={setReportMonth} className="w-full" />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Entite</label>
              <select value={reportEntityId} onChange={(e) => setReportEntityId(e.target.value)}
                className="w-full px-3 py-2 bg-surface-elevated border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500/50">
                <option value="">Toutes les entites</option>
                {entitySynthesis.filter((e) => e.entity).map((e) => (
                  <option key={e.entity!.id} value={e.entity!.id}>{e.entity!.name}</option>
                ))}
              </select>
            </div>

            {/* Preview */}
            {reportData?.report && reportData.report.length > 0 && (
              <div className="space-y-2">
                <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Apercu</label>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {reportData.report.map((group: any, gi: number) => (
                    <div key={gi} className="rounded-lg border border-white/5 overflow-hidden">
                      <div className="bg-white/5 px-3 py-1.5 flex items-center justify-between">
                        <span className="text-xs font-medium text-white">{group.entity?.name ?? 'Sans entite'}</span>
                        <span className="text-[10px] text-white/40">{group.sites.length} site{group.sites.length > 1 ? 's' : ''}</span>
                      </div>
                      <div className="px-3 py-1.5 flex items-center gap-3 text-[10px]">
                        {(() => {
                          const totals = group.sites.reduce((acc: any, s: any) => ({ ok: acc.ok + s.ok, nok: acc.nok + s.nok, pending: acc.pending + s.pending, overdue: acc.overdue + s.overdue }), { ok: 0, nok: 0, pending: 0, overdue: 0 });
                          return (
                            <>
                              <span className="text-status-ok">{totals.ok} conformes</span>
                              <span className="text-status-nok">{totals.nok} non conf.</span>
                              <span className="text-status-pending">{totals.pending} attente</span>
                              {totals.overdue > 0 && <span className="text-orange-500">{totals.overdue} retard</span>}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <button type="button" onClick={handleExportMonthly} disabled={!reportData?.report}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-500 text-white font-semibold text-sm hover:bg-blue-500/90 transition-colors disabled:opacity-40">
              <Download className="w-4 h-4" />
              Telecharger le rapport mensuel
            </button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={exportModal === 'ranking'} onOpenChange={(open) => !open && setExportModal(null)}>
        <DialogContent className="sm:max-w-md bg-surface-card border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-500/10 flex items-center justify-center shrink-0">
                <Trophy className="w-4 h-4 text-amber-400" />
              </div>
              Classement des sites
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            <p className="text-xs text-white/50">Export du classement de tous les sites tries par taux de conformite croissant, avec niveaux d'alerte (CRITIQUE, ATTENTION, OK).</p>

            {/* Preview top 5 */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-white/50 uppercase tracking-wider">Apercu — 5 sites les moins conformes</label>
              {[...sites].sort((a, b) => a.conformityRate - b.conformityRate).slice(0, 5).map((s, i) => (
                <div key={s.id} className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5">
                  <span className="text-[10px] text-white/30 w-4">#{i + 1}</span>
                  <span className="text-xs text-white flex-1 truncate">{s.name}</span>
                  <span className={`text-xs font-bold ${s.conformityRate < 50 ? 'text-status-nok' : s.conformityRate < 80 ? 'text-status-pending' : 'text-status-ok'}`}>{s.conformityRate}%</span>
                  <span className={`text-[9px] font-medium px-1.5 py-0.5 rounded ${s.conformityRate < 50 ? 'bg-status-nok/10 text-status-nok' : s.conformityRate < 80 ? 'bg-status-pending/10 text-status-pending' : 'bg-status-ok/10 text-status-ok'}`}>
                    {s.conformityRate < 50 ? 'CRITIQUE' : s.conformityRate < 80 ? 'ATTENTION' : 'OK'}
                  </span>
                </div>
              ))}
            </div>

            <button type="button" onClick={() => {
              const rankingSheet = [...sites]
                .sort((a, b) => a.conformityRate - b.conformityRate)
                .map((s, i) => ({
                  'Rang': i + 1,
                  'Site': s.name,
                  'Entite': s.entity?.name ?? '',
                  'Region': s.region ?? '',
                  'Conformite (%)': s.conformityRate,
                  'Tests total': s.stats.total,
                  'Conformes': s.stats.ok,
                  'Non conformes': s.stats.nok,
                  'En retard': s.stats.overdue,
                  'Alerte': s.conformityRate < 50 ? 'CRITIQUE' : s.conformityRate < 80 ? 'ATTENTION' : 'OK',
                }));
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rankingSheet), 'Classement');
              XLSX.writeFile(wb, `classement_sites_conformite.xlsx`);
              setExportModal(null);
            }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-amber-500 text-white font-semibold text-sm hover:bg-amber-500/90 transition-colors">
              <Download className="w-4 h-4" />
              Telecharger le classement
            </button>
          </div>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────

function RingGauge({ value, size, color }: { value: number; size: number; color: string }) {
  const r = (size - 6) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(value, 100) / 100) * circ;

  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={3} className="text-white/10" />
      <circle
        cx={size / 2} cy={size / 2} r={r}
        fill="none" stroke={color} strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={circ}
        strokeDashoffset={offset}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
    </svg>
  );
}

function MetricChip({ icon, label, value, color }: { icon: React.ReactNode; label: string; value: number; color: string }) {
  return (
    <div className="bg-surface-card rounded-xl px-3 py-2.5 flex items-center gap-2 border border-white/5">
      {icon}
      <div className="min-w-0">
        <p className={`text-sm font-bold ${color}`}>{value}</p>
        <p className="text-[10px] text-white/40 truncate">{label}</p>
      </div>
    </div>
  );
}

function StatusCard({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div className="bg-surface-card rounded-xl p-3.5 border border-white/5">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-2.5 h-2.5 rounded-full ${color}`} />
        <span className="text-xs text-white/50">{label}</span>
      </div>
      <div className="flex items-end justify-between">
        <p className="text-xl font-bold text-white">{count}</p>
        <span className="text-xs text-white/40">{pct}%</span>
      </div>
      <div className="h-1 rounded-full bg-white/10 mt-2 overflow-hidden">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%`, transition: 'width 0.5s ease' }} />
      </div>
    </div>
  );
}

function SiteCard({ site }: { site: SiteConformity }) {
  const statusColor = {
    ok: 'bg-status-ok',
    nok: 'bg-status-nok',
    pending: 'bg-status-pending',
  };

  return (
    <div className="bg-surface-card rounded-xl p-3 border border-white/5">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-2 h-2 rounded-full shrink-0 ${statusColor[site.globalStatus]}`} />
        <p className="text-sm font-medium text-white truncate">{site.name}</p>
      </div>
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-white/40 truncate">{site.region}</span>
        <span className={`text-sm font-bold ${
          site.conformityRate >= 80 ? 'text-status-ok' : site.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'
        }`}>{site.conformityRate}%</span>
      </div>
      <div className="flex gap-0.5 h-1.5 rounded-full overflow-hidden bg-white/10 mt-2">
        {site.stats.ok > 0 && <div className="bg-status-ok rounded-full" style={{ width: `${(site.stats.ok / site.stats.total) * 100}%` }} />}
        {site.stats.nok > 0 && <div className="bg-status-nok rounded-full" style={{ width: `${(site.stats.nok / site.stats.total) * 100}%` }} />}
        {site.stats.pending > 0 && <div className="bg-status-pending rounded-full" style={{ width: `${(site.stats.pending / site.stats.total) * 100}%` }} />}
      </div>
    </div>
  );
}

function SiteDetailCard({ site, selected, onClick }: { site: SiteConformity; selected?: boolean; onClick?: () => void }) {
  const statusColor = {
    ok: 'bg-status-ok',
    nok: 'bg-status-nok',
    pending: 'bg-status-pending',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`bg-surface-card rounded-xl p-5 space-y-4 border text-left transition-all w-full ${
        selected
          ? 'border-picoty-red ring-1 ring-picoty-red/30'
          : 'border-white/5 hover:ring-1 hover:ring-picoty-red/20 hover:border-white/10'
      }`}
    >
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full shrink-0 ${statusColor[site.globalStatus]}`} />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white truncate">{site.name}</p>
          <p className="text-xs text-white/60">{site.region}</p>
        </div>
        <p className={`text-xl font-bold ${
          site.conformityRate >= 80 ? 'text-status-ok' : site.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'
        }`}>{site.conformityRate}%</p>
      </div>

      <div className="flex gap-1 h-2.5 rounded-full overflow-hidden bg-white/10">
        {site.stats.ok > 0 && <div className="bg-status-ok rounded-full" style={{ width: `${(site.stats.ok / site.stats.total) * 100}%` }} />}
        {site.stats.nok > 0 && <div className="bg-status-nok rounded-full" style={{ width: `${(site.stats.nok / site.stats.total) * 100}%` }} />}
        {site.stats.overdue > 0 && <div className="bg-status-nok/60 rounded-full" style={{ width: `${(site.stats.overdue / site.stats.total) * 100}%` }} />}
        {site.stats.pending > 0 && <div className="bg-status-pending rounded-full" style={{ width: `${(site.stats.pending / site.stats.total) * 100}%` }} />}
      </div>

      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        <div>
          <p className="font-bold text-status-ok">{site.stats.ok}</p>
          <p className="text-white/60">Conformes</p>
        </div>
        <div>
          <p className="font-bold text-status-nok">{site.stats.nok}</p>
          <p className="text-white/60">Non conf.</p>
        </div>
        <div>
          <p className="font-bold text-status-nok">{site.stats.overdue}</p>
          <p className="text-white/60">Retard</p>
        </div>
        <div>
          <p className="font-bold text-status-pending">{site.stats.pending}</p>
          <p className="text-white/60">En attente</p>
        </div>
      </div>
    </button>
  );
}

function ReportCard({ icon, iconBg, title, description, tags, onClick }: {
  icon: React.ReactNode; iconBg: string; title: string; description: string; tags: string[]; onClick: () => void;
}) {
  return (
    <button type="button" onClick={onClick}
      className="bg-surface-card rounded-2xl p-5 border border-white/5 text-left hover:ring-1 hover:ring-picoty-red/30 hover:border-white/10 transition-all group space-y-3">
      <div className="flex items-center gap-3">
        <div className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center shrink-0`}>{icon}</div>
        <h3 className="font-semibold text-white text-sm">{title}</h3>
      </div>
      <p className="text-xs text-white/50 leading-relaxed">{description}</p>
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          {tags.map((t) => (
            <span key={t} className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white/5 text-white/40">{t}</span>
          ))}
        </div>
        <span className="text-xs text-picoty-red font-medium opacity-0 group-hover:opacity-100 transition-opacity">Configurer →</span>
      </div>
    </button>
  );
}

function SheetToggle({ icon, label, checked, onChange }: {
  icon: React.ReactNode; label: string; checked: boolean; onChange: (v: boolean) => void;
}) {
  return (
    <button type="button" onClick={() => onChange(!checked)}
      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs text-left transition-colors ${
        checked ? 'bg-white/5 border-picoty-red/30 text-white' : 'border-white/5 text-white/30 hover:text-white/50'
      }`}>
      <div className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${checked ? 'bg-picoty-red border-picoty-red' : 'border-white/20'}`}>
        {checked && <Check className="w-3 h-3 text-white" />}
      </div>
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  );
}


// ─── Monthly Stacked Bar Chart ──────────────────────────────────────

function MonthlyBarChart({ data }: { data: ChartPoint[] }) {
  const [hovered, setHovered] = useState<number | null>(null);

  if (data.length === 0) return null;

  const maxTotal = Math.max(...data.map((d) => d.total), 1);
  const BAR_HEIGHT = 220; // px

  return (
    <div className="space-y-3">
      {/* Bars grid */}
      <div className="flex items-end gap-2" style={{ height: BAR_HEIGHT }}>
        {data.map((d, i) => {
          const totalH = Math.round((d.total / maxTotal) * BAR_HEIGHT);
          const segments = [
            { key: 'ok', value: d.ok, color: '#22C55E' },
            { key: 'nok', value: d.nok, color: '#EF4444' },
            { key: 'overdue', value: d.overdue, color: 'rgba(255,255,255,0.15)' },
            { key: 'pending', value: d.pending, color: '#F59E0B' },
          ];
          const conformRate = (d.ok + d.nok) > 0 ? Math.round((d.ok / (d.ok + d.nok)) * 100) : 0;
          const isHovered = hovered === i;

          // Compute pixel heights for each segment
          let remaining = totalH;
          const segHeights = segments.map((seg, si) => {
            if (si === segments.length - 1) {
              const h = seg.value > 0 ? remaining : 0;
              remaining = 0;
              return h;
            }
            const h = d.total > 0 ? Math.round((seg.value / d.total) * totalH) : 0;
            remaining -= h;
            return h;
          });

          const parts = d.month.split('-');
          const label = `${MONTH_LABELS[parts[1]!] ?? parts[1]} ${parts[0]!.slice(2)}`;

          return (
            <div
              key={i}
              className="flex-1 flex flex-col items-center relative"
              style={{ height: BAR_HEIGHT }}
              onMouseEnter={() => setHovered(i)}
              onMouseLeave={() => setHovered(null)}
            >
              {/* Tooltip — positioned at bar top, flips left/right to stay in view */}
              {isHovered && (
                <div
                  className={`absolute z-30 pointer-events-none ${
                    i < data.length / 2 ? 'left-full ml-2' : 'right-full mr-2'
                  }`}
                  style={{ bottom: Math.max(totalH - 8, 0) }}
                >
                  <div className="bg-surface-elevated/95 backdrop-blur-sm border border-white/10 rounded-xl px-3.5 py-3 text-[11px] whitespace-nowrap shadow-2xl min-w-[160px]">
                    <p className="font-bold text-white text-xs mb-2">{label}</p>
                    <div className="space-y-1.5">
                      {[
                        { label: 'Conformes', value: d.ok, color: 'bg-status-ok', textColor: 'text-status-ok' },
                        { label: 'Non conf.', value: d.nok, color: 'bg-status-nok', textColor: 'text-status-nok' },
                        { label: 'En attente', value: d.pending, color: 'bg-status-pending', textColor: 'text-status-pending' },
                        { label: 'En retard', value: d.overdue, color: 'bg-white/20', textColor: 'text-white/50' },
                      ].map((row) => (
                        <div key={row.label} className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-sm shrink-0 ${row.color}`} />
                          <span className="text-white/60 flex-1">{row.label}</span>
                          <span className={`font-semibold ${row.textColor}`}>{row.value}</span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-2 pt-2 border-t border-white/10 flex items-center justify-between">
                      <span className="text-white/50">Conformite</span>
                      <span className={`font-bold text-sm ${
                        conformRate >= 80 ? 'text-status-ok' : conformRate >= 50 ? 'text-status-pending' : 'text-status-nok'
                      }`}>{conformRate}%</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Stacked bar — aligned to bottom */}
              <div className="mt-auto w-full flex flex-col rounded-t-lg overflow-hidden cursor-pointer" style={{ height: totalH > 0 ? totalH : 0 }}>
                {segments.map((seg, si) => (
                  segHeights[si]! > 0 ? (
                    <div
                      key={seg.key}
                      style={{ height: segHeights[si], backgroundColor: seg.color, opacity: isHovered ? 1 : 0.75 }}
                      className="transition-opacity w-full"
                    />
                  ) : null
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Labels + conformity rate row */}
      <div className="flex gap-2">
        {data.map((d, i) => {
          const parts = d.month.split('-');
          const label = MONTH_LABELS[parts[1]!] ?? parts[1];
          const year = parts[0]!.slice(2);
          const conformRate = (d.ok + d.nok) > 0 ? Math.round((d.ok / (d.ok + d.nok)) * 100) : 0;
          return (
            <div key={i} className="flex-1 text-center space-y-0.5">
              <p className={`text-[11px] font-semibold ${
                conformRate >= 80 ? 'text-status-ok' : conformRate >= 50 ? 'text-status-pending' : 'text-status-nok'
              }`}>
                {(d.ok + d.nok) > 0 ? `${conformRate}%` : '-'}
              </p>
              <p className="text-[10px] text-white/40">{label}</p>
              <p className="text-[9px] text-white/25">{year}</p>
            </div>
          );
        })}
      </div>

      {/* Summary */}
      <div className="flex items-center justify-between pt-2 border-t border-white/5 text-xs text-white/40">
        <span>{data.reduce((a, d) => a + d.total, 0)} tests sur {data.length} mois</span>
        <span>
          Conformite moy. : {(() => {
            const ok = data.reduce((a, d) => a + d.ok, 0);
            const done = data.reduce((a, d) => a + d.ok + d.nok, 0);
            return done > 0 ? Math.round((ok / done) * 100) : 0;
          })()}%
        </span>
      </div>
    </div>
  );
}

// ─── Status Donut Chart ─────────────────────────────────────────────

function StatusDonut({ ok, nok, pending, overdue }: { ok: number; nok: number; pending: number; overdue: number }) {
  const total = ok + nok + pending + overdue;
  if (total === 0) return null;

  const slices = [
    { value: ok, color: '#22C55E', label: 'Conformes' },
    { value: nok, color: '#EF4444', label: 'Non conformes' },
    { value: overdue, color: '#F97316', label: 'En retard' },
    { value: pending, color: '#F59E0B', label: 'En attente' },
  ].filter((s) => s.value > 0);

  const size = 160;
  const cx = size / 2;
  const cy = size / 2;
  const r = 58;
  const strokeW = 22;

  let cumAngle = -90;
  const arcs = slices.map((s) => {
    const angle = (s.value / total) * 360;
    const startAngle = cumAngle;
    cumAngle += angle;
    const endAngle = cumAngle;
    const largeArc = angle > 180 ? 1 : 0;
    const rad = (a: number) => (a * Math.PI) / 180;
    const x1 = cx + r * Math.cos(rad(startAngle));
    const y1 = cy + r * Math.sin(rad(startAngle));
    const x2 = cx + r * Math.cos(rad(endAngle));
    const y2 = cy + r * Math.sin(rad(endAngle));
    const d = `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
    return { ...s, d, pct: Math.round((s.value / total) * 100) };
  });

  return (
    <div className="flex items-center justify-center gap-8">
      <svg width={size} height={size} className="shrink-0">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="currentColor" strokeWidth={strokeW} className="text-white/5" />
        {arcs.map((arc, i) => (
          <path key={i} d={arc.d} fill="none" stroke={arc.color} strokeWidth={strokeW} strokeLinecap="butt" />
        ))}
        <text x={cx} y={cy - 6} textAnchor="middle" className="fill-white text-lg font-bold" style={{ fontSize: 20 }}>{total}</text>
        <text x={cx} y={cy + 12} textAnchor="middle" className="fill-white/40" style={{ fontSize: 10 }}>tests</text>
      </svg>
      <div className="space-y-2">
        {arcs.map((arc, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-sm shrink-0" style={{ backgroundColor: arc.color }} />
            <span className="text-xs text-white/70">{arc.label}</span>
            <span className="text-xs font-bold text-white ml-auto">{arc.value}</span>
            <span className="text-[10px] text-white/40 w-8 text-right">{arc.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Entity Horizontal Bar Chart ────────────────────────────────────

interface EntitySynthItem {
  entity: { id: string; name: string; slug: string } | null;
  total: number;
  ok: number;
  nok: number;
  pending: number;
  overdue: number;
  siteCount: number;
}

function EntityBarChart({ data }: { data: EntitySynthItem[] }) {
  if (data.length === 0) return null;
  const maxTotal = Math.max(...data.map((d) => d.total), 1);

  return (
    <div className="space-y-3">
      {data.map((es) => {
        const rate = es.total > 0 ? Math.round((es.ok / es.total) * 100) : 0;
        const okW = es.total > 0 ? (es.ok / maxTotal) * 100 : 0;
        const nokW = es.total > 0 ? (es.nok / maxTotal) * 100 : 0;
        const overdueW = es.total > 0 ? (es.overdue / maxTotal) * 100 : 0;
        const pendingW = es.total > 0 ? (es.pending / maxTotal) * 100 : 0;
        return (
          <div key={es.entity?.id ?? 'none'}>
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs text-white font-medium">{es.entity?.name ?? 'Sans entite'}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-white/40">{es.siteCount} sites · {es.total} tests</span>
                <span className={`text-xs font-bold ${rate >= 80 ? 'text-status-ok' : rate >= 50 ? 'text-status-pending' : 'text-status-nok'}`}>{rate}%</span>
              </div>
            </div>
            <div className="flex h-6 rounded-lg overflow-hidden bg-white/5">
              {okW > 0 && <div className="bg-status-ok transition-all" style={{ width: `${okW}%` }} />}
              {nokW > 0 && <div className="bg-status-nok transition-all" style={{ width: `${nokW}%` }} />}
              {overdueW > 0 && <div className="bg-orange-500 transition-all" style={{ width: `${overdueW}%` }} />}
              {pendingW > 0 && <div className="bg-status-pending transition-all" style={{ width: `${pendingW}%` }} />}
            </div>
          </div>
        );
      })}
      <div className="flex items-center gap-4 justify-center pt-1">
        <span className="flex items-center gap-1.5 text-[10px] text-white/40"><span className="w-2.5 h-2.5 rounded-sm bg-status-ok inline-block" /> Conformes</span>
        <span className="flex items-center gap-1.5 text-[10px] text-white/40"><span className="w-2.5 h-2.5 rounded-sm bg-status-nok inline-block" /> Non conf.</span>
        <span className="flex items-center gap-1.5 text-[10px] text-white/40"><span className="w-2.5 h-2.5 rounded-sm bg-orange-500 inline-block" /> Retard</span>
        <span className="flex items-center gap-1.5 text-[10px] text-white/40"><span className="w-2.5 h-2.5 rounded-sm bg-status-pending inline-block" /> En attente</span>
      </div>
    </div>
  );
}

// ─── Site Heatmap Grid (sorted by conformity) ──────────────────────

function SiteBarChart({ sites }: { sites: SiteConformity[] }) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const sorted = useMemo(() => [...sites].sort((a, b) => a.conformityRate - b.conformityRate), [sites]);

  if (sorted.length === 0) return <p className="text-sm text-white/60 text-center py-4">Aucun site</p>;

  const hovered = hoveredId ? sorted.find((s) => s.id === hoveredId) : null;

  const cellColor = (rate: number) => {
    if (rate >= 90) return 'bg-emerald-500';
    if (rate >= 80) return 'bg-emerald-500/70';
    if (rate >= 60) return 'bg-amber-500/70';
    if (rate >= 40) return 'bg-orange-500/70';
    if (rate > 0) return 'bg-red-500/70';
    return 'bg-white/10';
  };

  return (
    <div className="space-y-4">
      {/* Heatmap grid */}
      <div className="flex flex-wrap gap-1.5">
        {sorted.map((site) => (
          <div
            key={site.id}
            onMouseEnter={() => setHoveredId(site.id)}
            onMouseLeave={() => setHoveredId(null)}
            className={`w-10 h-10 rounded-lg ${cellColor(site.conformityRate)} flex items-center justify-center cursor-default transition-all ${
              hoveredId === site.id ? 'ring-2 ring-white/60 scale-110 z-10' : 'hover:ring-1 hover:ring-white/30'
            }`}
          >
            <span className="text-[10px] font-bold text-white drop-shadow-sm">{site.conformityRate}</span>
          </div>
        ))}
      </div>

      {/* Tooltip detail */}
      <div className={`h-14 rounded-xl bg-surface-card border border-white/10 px-4 flex items-center gap-4 transition-opacity ${hovered ? 'opacity-100' : 'opacity-0'}`}>
        {hovered && (
          <>
            <div className={`w-3 h-3 rounded-full shrink-0 ${cellColor(hovered.conformityRate)}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{hovered.name}</p>
              <p className="text-[11px] text-white/40">{hovered.region}{hovered.entity ? ` · ${hovered.entity.name}` : ''}</p>
            </div>
            <div className="flex items-center gap-3 text-xs shrink-0">
              <span className="text-status-ok">{hovered.stats.ok} ok</span>
              <span className="text-status-nok">{hovered.stats.nok} nok</span>
              <span className="text-status-pending">{hovered.stats.pending} att.</span>
              {hovered.stats.overdue > 0 && <span className="text-orange-500">{hovered.stats.overdue} retard</span>}
            </div>
            <span className={`text-xl font-bold shrink-0 ${
              hovered.conformityRate >= 80 ? 'text-status-ok' : hovered.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'
            }`}>{hovered.conformityRate}%</span>
          </>
        )}
      </div>

      {/* Gradient legend */}
      <div className="flex items-center gap-2 justify-center">
        <span className="text-[10px] text-white/40">0%</span>
        <div className="flex h-2.5 rounded-full overflow-hidden w-48">
          <div className="flex-1 bg-red-500/70" />
          <div className="flex-1 bg-orange-500/70" />
          <div className="flex-1 bg-amber-500/70" />
          <div className="flex-1 bg-emerald-500/70" />
          <div className="flex-1 bg-emerald-500" />
        </div>
        <span className="text-[10px] text-white/40">100%</span>
      </div>
    </div>
  );
}
