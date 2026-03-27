import { useState } from 'react';
import { Download, FileSpreadsheet, CalendarDays, BarChart3, Table2, Trophy, TrendingUp, Check } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MonthPicker } from '@/components/ui/MonthPicker';
import * as XLSX from 'xlsx';
import { ReportCard, SheetToggle, MONTH_LABELS, type SiteConformity, type KPIs, type ChartPoint, type EntitySynthItem } from './conformity-utils';

interface ExportSectionProps {
  sites: SiteConformity[];
  kpis: KPIs | null;
  completionRate: number;
  pendingCount: number;
  okCount: number;
  sitesByStatus: { ok: number; nok: number; pending: number };
  chartData: ChartPoint[];
  evolutionData: { month: string; conformityPct: number; completionPct: number }[];
  entitySynthesis: EntitySynthItem[];
  reportData: any;
  reportMonth: string;
  setReportMonth: (v: string) => void;
  reportEntityId: string;
  setReportEntityId: (v: string) => void;
}

export function ExportSection({
  sites,
  kpis,
  completionRate,
  pendingCount,
  okCount,
  sitesByStatus,
  chartData,
  evolutionData,
  entitySynthesis,
  reportData,
  reportMonth,
  setReportMonth,
  reportEntityId,
  setReportEntityId,
}: ExportSectionProps) {
  const now = new Date();
  const [exportModal, setExportModal] = useState<string | null>(null);
  const [exportSiteIds, setExportSiteIds] = useState<Set<string>>(new Set());
  const [exportFromMonth, setExportFromMonth] = useState(`${now.getFullYear()}-01`);
  const [exportToMonth, setExportToMonth] = useState(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`);
  const [exportSheets, setExportSheets] = useState({ kpis: true, synthese: true, classement: true, evolution: true });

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

  return (
    <>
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
                <span className="text-white/30 text-sm">{'\u2192'}</span>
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
    </>
  );
}
