import { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Download, TrendingUp, AlertTriangle, CheckCircle2, Clock, XCircle, FileSpreadsheet, CalendarDays } from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { api } from '../../lib/api';
import { ConformitySkeleton } from '../../components/ui/PageSkeletons';
import * as XLSX from 'xlsx';

interface SiteConformity {
  id: string;
  name: string;
  region: string | null;
  globalStatus: 'ok' | 'nok' | 'pending';
  conformityRate: number;
  stats: { total: number; ok: number; nok: number; pending: number; overdue: number };
}

interface KPIs {
  totalSites: number;
  totalTests: number;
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

  // Export state
  const now = new Date();
  const [exportSiteIds, setExportSiteIds] = useState<Set<string>>(new Set());
  const [exportFromMonth, setExportFromMonth] = useState(`${now.getFullYear()}-01`);
  const [exportToMonth, setExportToMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);

  const { data: dashboardData, isLoading: loadingDash } = useQuery({
    queryKey: ['conformity-dashboard'],
    queryFn: () => api.get('/conformity/dashboard').then(r => r.data),
    staleTime: 5 * 60_000,
  });
  const kpis: KPIs | null = dashboardData?.kpis ?? null;
  const sites: SiteConformity[] = dashboardData?.sites ?? [];

  const { data: statsData, isLoading: loadingStats } = useQuery({
    queryKey: ['conformity-stats'],
    queryFn: () => api.get('/conformity/stats?months=12').then(r => r.data),
    staleTime: 5 * 60_000,
  });
  const chartData: ChartPoint[] = statsData?.chartData ?? [];

  const loading = loadingDash || loadingStats;
  const searchedSites = siteSearch
    ? sites.filter((s) =>
        s.name.toLowerCase().includes(siteSearch.toLowerCase()) ||
        (s.region ?? '').toLowerCase().includes(siteSearch.toLowerCase())
      )
    : sites;
  const paginatedSites = searchedSites.slice((sitePage - 1) * SITES_PER_PAGE, sitePage * SITES_PER_PAGE);
  const totalSitePages = Math.ceil(searchedSites.length / SITES_PER_PAGE);

  // Derived metrics
  const completionRate = kpis
    ? kpis.totalTests > 0
      ? Math.round(((kpis.totalTests - kpis.overdueCount - sites.reduce((a, s) => a + s.stats.pending, 0)) / kpis.totalTests) * 100)
      : 0
    : 0;

  const pendingCount = sites.reduce((a, s) => a + s.stats.pending, 0);
  const okCount = kpis ? kpis.totalTests - kpis.nonConformCount - kpis.overdueCount - pendingCount : 0;

  // Derive % conformity and % completion per month from chartData
  const evolutionData = useMemo(() => chartData.map(d => {
    const done = d.ok + d.nok; // tests with a result
    const conformityPct = done > 0 ? Math.round((d.ok / done) * 100) : 0;
    const completionPct = d.total > 0 ? Math.round((d.completed / d.total) * 100) : 0;
    return { month: d.month, conformityPct, completionPct };
  }), [chartData]);

  // Sites by status for the breakdown
  const sitesByStatus = useMemo(() => {
    const ok = sites.filter(s => s.globalStatus === 'ok').length;
    const nok = sites.filter(s => s.globalStatus === 'nok').length;
    const pending = sites.filter(s => s.globalStatus === 'pending').length;
    return { ok, nok, pending };
  }, [sites]);

  // Export
  const handleExport = () => {
    const selectedSites = exportSiteIds.size > 0
      ? sites.filter(s => exportSiteIds.has(s.id))
      : sites;

    // Sheet 1: Synthèse par site
    const synthSheet = selectedSites.map(s => ({
      'Site': s.name,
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

    // Sheet 2: KPIs globaux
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

    // Sheet 3: Evolution mensuelle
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

    // Sheet 4: Classement sites
    const rankingSheet = [...selectedSites]
      .sort((a, b) => a.conformityRate - b.conformityRate)
      .map((s, i) => ({
        'Rang': i + 1,
        'Site': s.name,
        'Region': s.region ?? '',
        'Conformite (%)': s.conformityRate,
        'Non conformes': s.stats.nok,
        'En retard': s.stats.overdue,
        'Alerte': s.conformityRate < 50 ? 'CRITIQUE' : s.conformityRate < 80 ? 'ATTENTION' : 'OK',
      }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiSheet), 'KPIs Globaux');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(synthSheet), 'Synthese par site');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rankingSheet), 'Classement');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(evolutionSheet), 'Evolution mensuelle');
    XLSX.writeFile(wb, `conformite_picoty_${exportFromMonth}_${exportToMonth}.xlsx`);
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
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-white">Tableau de conformite</h1>
        <button
          type="button"
          onClick={() => setActiveTab('export')}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-surface-card border border-white/10 text-sm text-white/60 hover:text-white hover:border-picoty-red/30 transition-colors"
        >
          <Download className="w-4 h-4" />
          <span className="hidden sm:inline">Exporter</span>
        </button>
      </div>

      {/* Tab navigation */}
      <TabsList className="bg-transparent border-b border-border rounded-none w-full justify-start gap-1 p-0 h-auto">
        <TabsTrigger value="synthese" className="data-[state=active]:text-picoty-red data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-picoty-red rounded-none px-4 py-2.5">
          Synthese
        </TabsTrigger>
        <TabsTrigger value="sites" className="data-[state=active]:text-picoty-red data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-picoty-red rounded-none px-4 py-2.5">
          Sites
        </TabsTrigger>
        <TabsTrigger value="analyse" className="data-[state=active]:text-picoty-red data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-picoty-red rounded-none px-4 py-2.5">
          Analyse
        </TabsTrigger>
        <TabsTrigger value="export" className="data-[state=active]:text-picoty-red data-[state=active]:shadow-none border-b-2 border-transparent data-[state=active]:border-picoty-red rounded-none px-4 py-2.5">
          <FileSpreadsheet className="w-4 h-4 mr-1.5" />
          Export
        </TabsTrigger>
      </TabsList>

      {/* ─── KPI Hero ─── */}
      {kpis && activeTab !== 'export' && (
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
              value={kpis.conformityRate}
              size={52}
              color={kpis.conformityRate >= 80 ? '#22C55E' : kpis.conformityRate >= 50 ? '#F59E0B' : '#EF4444'}
            />
            <div>
              <p className={`text-lg font-bold ${
                kpis.conformityRate >= 80 ? 'text-status-ok' : kpis.conformityRate >= 50 ? 'text-status-pending' : 'text-status-nok'
              }`}>{kpis.conformityRate}%</p>
              <p className="text-[11px] text-white/50">Conformite</p>
            </div>
          </div>

          {/* Overdue */}
          <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
            <div className="w-[52px] h-[52px] rounded-full bg-status-nok/10 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-status-nok" />
            </div>
            <div>
              <p className="text-lg font-bold text-status-nok">{kpis.overdueCount}</p>
              <p className="text-[11px] text-white/50">En retard</p>
            </div>
          </div>

          {/* Sites */}
          <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
            <div className="w-[52px] h-[52px] rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
              <span className="text-picoty-red font-bold text-lg">{kpis.totalSites}</span>
            </div>
            <div>
              <p className="text-lg font-bold text-white">{kpis.totalSites}</p>
              <p className="text-[11px] text-white/50">Sites</p>
            </div>
          </div>
        </div>
      )}

      {/* Secondary metric strip */}
      {kpis && activeTab !== 'export' && (
        <div className="grid grid-cols-4 gap-2">
          <MetricChip icon={<CheckCircle2 className="w-3.5 h-3.5 text-status-ok" />} label="Conformes" value={okCount} color="text-status-ok" />
          <MetricChip icon={<XCircle className="w-3.5 h-3.5 text-status-nok" />} label="Non conf." value={kpis.nonConformCount} color="text-status-nok" />
          <MetricChip icon={<Clock className="w-3.5 h-3.5 text-status-pending" />} label="En attente" value={pendingCount} color="text-status-pending" />
          <MetricChip icon={<TrendingUp className="w-3.5 h-3.5 text-white/40" />} label="Total" value={kpis.totalTests} color="text-white" />
        </div>
      )}

      {/* ─── Tab: Synthese ─── */}
      <TabsContent value="synthese" className="space-y-6 mt-0">
        {/* Site status breakdown */}
        <div className="grid grid-cols-3 gap-3">
          <StatusCard label="Sites conformes" count={sitesByStatus.ok} total={sites.length} color="bg-status-ok" />
          <StatusCard label="Non conformes" count={sitesByStatus.nok} total={sites.length} color="bg-status-nok" />
          <StatusCard label="En attente" count={sitesByStatus.pending} total={sites.length} color="bg-status-pending" />
        </div>

        {/* Chart */}
        {evolutionData.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Evolution de la conformite</h3>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-0.5 rounded-full bg-status-ok inline-block" /> Conformite</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-0.5 rounded-full bg-picoty-red inline-block" /> Completion</span>
              </div>
            </div>
            <ConformityEvolutionChart data={evolutionData} />
          </Card>
        )}

        {/* Sites grid */}
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-white shrink-0">Sites ({searchedSites.length})</h3>
            {sites.length > 5 && (
              <div className="relative flex-1 max-w-xs">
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
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {paginatedSites.map((site) => (
              <SiteCard key={site.id} site={site} />
            ))}
          </div>
          {paginatedSites.length === 0 && (
            <p className="text-sm text-white/60 text-center py-4">Aucun site trouve</p>
          )}
          {totalSitePages > 1 && <Pagination page={sitePage} total={totalSitePages} onChange={setSitePage} />}
        </div>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {paginatedSites.map((site) => (
            <SiteDetailCard key={site.id} site={site} />
          ))}
        </div>
        {paginatedSites.length === 0 && (
          <p className="text-sm text-white/60 text-center py-4">Aucun site trouve</p>
        )}
        {totalSitePages > 1 && <Pagination page={sitePage} total={totalSitePages} onChange={setSitePage} />}
      </TabsContent>

      {/* ─── Tab: Analyse ─── */}
      <TabsContent value="analyse" className="space-y-4 mt-0">
        {evolutionData.length > 0 && (
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-white">Tendance conformite vs completion</h3>
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-0.5 rounded-full bg-status-ok inline-block" /> Conformite</span>
                <span className="flex items-center gap-1.5 text-[11px] text-white/50"><span className="w-2.5 h-0.5 rounded-full bg-picoty-red inline-block" /> Completion</span>
              </div>
            </div>
            <ConformityEvolutionChart data={evolutionData} />
          </Card>
        )}

        <Card>
          <h3 className="font-semibold text-white mb-4">Conformite par site</h3>
          <div className="space-y-2.5">
            {[...sites].sort((a, b) => a.conformityRate - b.conformityRate).map((site) => (
              <div key={site.id} className="flex items-center gap-3">
                <span className="text-xs text-white w-32 truncate shrink-0">{site.name}</span>
                <div className="flex-1 relative">
                  <Progress
                    value={site.conformityRate}
                    className="h-5 bg-white/10"
                  />
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] font-bold text-white">
                    {site.conformityRate}%
                  </span>
                </div>
                {site.conformityRate < 50 && (
                  <AlertTriangle className="w-3.5 h-3.5 text-status-nok shrink-0" />
                )}
              </div>
            ))}
          </div>
        </Card>
      </TabsContent>

      {/* ─── Tab: Export ─── */}
      <TabsContent value="export" className="space-y-6 mt-0">
        <Card>
          <div className="space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-picoty-red/10 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-picoty-red" />
              </div>
              <div>
                <h3 className="font-semibold text-white">Export des donnees de conformite</h3>
                <p className="text-xs text-white/50">Generez un fichier Excel avec les KPIs, synthese par site, classement et evolution mensuelle</p>
              </div>
            </div>

            {/* Period selector */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-white/60 uppercase tracking-wider flex items-center gap-1.5">
                <CalendarDays className="w-3.5 h-3.5" />
                Periode
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="month"
                  value={exportFromMonth}
                  onChange={(e) => setExportFromMonth(e.target.value)}
                  className="flex-1 px-3 py-2 bg-surface-elevated border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                />
                <span className="text-white/40 text-sm">a</span>
                <input
                  type="month"
                  value={exportToMonth}
                  onChange={(e) => setExportToMonth(e.target.value)}
                  className="flex-1 px-3 py-2 bg-surface-elevated border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                />
              </div>
            </div>

            {/* Site selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-white/60 uppercase tracking-wider">
                  Sites ({exportSiteIds.size === 0 ? 'tous' : exportSiteIds.size})
                </label>
                {exportSiteIds.size > 0 && (
                  <button type="button" onClick={() => setExportSiteIds(new Set())} className="text-xs text-picoty-red hover:underline">
                    Tout deselectionner
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-48 overflow-y-auto pr-1">
                {sites.map((site) => {
                  const checked = exportSiteIds.has(site.id);
                  return (
                    <label
                      key={site.id}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg cursor-pointer text-xs transition-colors ${
                        checked ? 'bg-picoty-red/10 text-white' : 'bg-surface-elevated text-white/60 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleExportSite(site.id)}
                        className="w-3.5 h-3.5 rounded border-white/20 text-picoty-red focus:ring-picoty-red/30"
                      />
                      <span className="truncate">{site.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Metrics preview */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-white/60 uppercase tracking-wider">
                Contenu du fichier
              </label>
              <div className="grid grid-cols-2 gap-2">
                <ExportPreviewItem label="KPIs Globaux" description="Taux, volumes, statuts" />
                <ExportPreviewItem label="Synthese par site" description="Stats detaillees par site" />
                <ExportPreviewItem label="Classement" description="Sites tries par conformite" />
                <ExportPreviewItem label="Evolution mensuelle" description="Tendance sur 12 mois" />
              </div>
            </div>

            {/* Export button */}
            <button
              type="button"
              onClick={handleExport}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-picoty-red text-white font-medium text-sm hover:bg-picoty-red-dark transition-colors"
            >
              <Download className="w-4 h-4" />
              Telecharger le rapport Excel
            </button>
          </div>
        </Card>
      </TabsContent>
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

function SiteDetailCard({ site }: { site: SiteConformity }) {
  const statusColor = {
    ok: 'bg-status-ok',
    nok: 'bg-status-nok',
    pending: 'bg-status-pending',
  };

  return (
    <div className="bg-surface-card rounded-xl p-5 space-y-4 border border-white/5">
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
    </div>
  );
}

function ExportPreviewItem({ label, description }: { label: string; description: string }) {
  return (
    <div className="bg-surface-elevated rounded-lg px-3 py-2.5 border border-white/5">
      <p className="text-xs font-medium text-white">{label}</p>
      <p className="text-[10px] text-white/40">{description}</p>
    </div>
  );
}

function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (p: number) => void }) {
  return (
    <div className="flex items-center justify-center gap-3 pt-2">
      <button type="button" onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1} className="px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-30 text-white/60 hover:bg-white/5">Precedent</button>
      <span className="text-sm text-white/60">{page} / {total}</span>
      <button type="button" onClick={() => onChange(Math.min(total, page + 1))} disabled={page >= total} className="px-3 py-1.5 rounded-lg text-sm font-medium disabled:opacity-30 text-white/60 hover:bg-white/5">Suivant</button>
    </div>
  );
}

// ─── Dual-line Evolution Chart (conformity % + completion %) ────────

interface EvolutionPoint {
  month: string;
  conformityPct: number;
  completionPct: number;
}

function ConformityEvolutionChart({ data }: { data: EvolutionPoint[] }) {
  if (data.length === 0) return null;

  const W = 100;
  const H = 44;
  const padX = 0;
  const padY = 3;
  const chartW = W - padX * 2;
  const chartH = H - padY * 2;

  // Fixed 0-100% scale
  const toY = (pct: number) => padY + chartH - (Math.min(pct, 100) / 100) * chartH;
  const toX = (i: number) => padX + (i / Math.max(data.length - 1, 1)) * chartW;

  const conformityPts = data.map((d, i) => ({ x: toX(i), y: toY(d.conformityPct) }));
  const completionPts = data.map((d, i) => ({ x: toX(i), y: toY(d.completionPct) }));

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');

  const buildArea = (pts: { x: number; y: number }[]) => {
    const line = buildPath(pts);
    return `${line} L${pts[pts.length - 1]!.x.toFixed(2)},${H} L${pts[0]!.x.toFixed(2)},${H} Z`;
  };

  // Grid at 0%, 25%, 50%, 75%, 100%
  const gridPcts = [0, 25, 50, 75, 100];

  return (
    <div>
      {/* Y-axis labels */}
      <div className="relative">
        <div className="absolute left-0 top-0 bottom-6 w-8 flex flex-col justify-between pointer-events-none z-10">
          {[...gridPcts].reverse().map((pct) => (
            <span key={pct} className="text-[9px] text-white/30 leading-none">{pct}%</span>
          ))}
        </div>

        <div className="pl-9 relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-52 sm:h-60" preserveAspectRatio="none">
            {/* Grid lines */}
            {gridPcts.map((pct) => {
              const y = toY(pct);
              return (
                <line key={pct} x1={padX} y1={y} x2={W - padX} y2={y} stroke="#ffffff" strokeWidth="0.1" strokeOpacity={pct === 50 ? 0.25 : 0.1} />
              );
            })}

            {/* Gradient fills */}
            <defs>
              <linearGradient id="conformGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22C55E" stopOpacity="0.15" />
                <stop offset="100%" stopColor="#22C55E" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="completGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#C8102E" stopOpacity="0.1" />
                <stop offset="100%" stopColor="#C8102E" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Areas */}
            <path d={buildArea(conformityPts)} fill="url(#conformGrad)" />
            <path d={buildArea(completionPts)} fill="url(#completGrad)" />

            {/* Lines */}
            <path d={buildPath(completionPts)} fill="none" stroke="#C8102E" strokeWidth="0.4" strokeLinecap="round" strokeLinejoin="round" strokeOpacity="0.7" />
            <path d={buildPath(conformityPts)} fill="none" stroke="#22C55E" strokeWidth="0.5" strokeLinecap="round" strokeLinejoin="round" />

            {/* Dots — conformity */}
            {conformityPts.map((p, i) => (
              <g key={`c-${i}`}>
                <circle cx={p.x} cy={p.y} r="1.2" fill="#0f0f0f" />
                <circle cx={p.x} cy={p.y} r="0.7" fill="#22C55E" />
              </g>
            ))}
            {/* Dots — completion */}
            {completionPts.map((p, i) => (
              <g key={`p-${i}`}>
                <circle cx={p.x} cy={p.y} r="1" fill="#0f0f0f" />
                <circle cx={p.x} cy={p.y} r="0.55" fill="#C8102E" />
              </g>
            ))}

          </svg>

          {/* Value labels on last point — HTML to avoid preserveAspectRatio distortion */}
          {data.length > 0 && (
            <>
              <div
                className="absolute text-[11px] font-bold text-status-ok pointer-events-none"
                style={{
                  right: 0,
                  bottom: `calc(${(data[data.length - 1]!.conformityPct / 100) * 100}% + 12px)`,
                }}
              >
                {data[data.length - 1]!.conformityPct}%
              </div>
              <div
                className="absolute text-[11px] font-bold text-picoty-red pointer-events-none"
                style={{
                  right: 0,
                  bottom: `calc(${(data[data.length - 1]!.completionPct / 100) * 100}% + 12px)`,
                }}
              >
                {data[data.length - 1]!.completionPct}%
              </div>
            </>
          )}

          {/* X-axis labels */}
          <div className="flex justify-between px-0.5 -mt-1">
            {data.map((d, i) => {
              const parts = d.month.split('-');
              const label = MONTH_LABELS[parts[1]!] ?? parts[1];
              return (
                <span
                  key={i}
                  className={`text-[10px] text-white/50 ${data.length > 6 && i % 2 !== 0 ? 'hidden sm:inline' : ''}`}
                >
                  {label}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
