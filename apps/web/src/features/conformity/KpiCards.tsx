import { CheckCircle2, XCircle, Clock, TrendingUp, AlertTriangle } from 'lucide-react';
import { RingGauge, MetricChip, type KPIs } from './conformity-utils';

interface KpiCardsProps {
  activeKpis: KPIs;
  completionRate: number;
  okCount: number;
  pendingCount: number;
}

export function KpiCards({ activeKpis, completionRate, okCount, pendingCount }: KpiCardsProps) {
  return (
    <>
      {/* KPI Hero */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {/* Completion ring */}
        <div className="bg-surface-card rounded-[20px] p-4 flex items-center gap-3 border border-white/5">
          <RingGauge value={completionRate} size={52} color="#C8102E" />
          <div>
            <p className="text-lg font-bold text-white">{completionRate}%</p>
            <p className="text-[11px] text-white/50">Complétion</p>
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
            <p className="text-[11px] text-white/50">Conformité</p>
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

      {/* Secondary metric strip */}
      <div className="grid grid-cols-4 gap-2">
        <MetricChip icon={<CheckCircle2 className="w-3.5 h-3.5 text-status-ok" />} label="Conformes" value={okCount} color="text-status-ok" />
        <MetricChip icon={<XCircle className="w-3.5 h-3.5 text-status-nok" />} label="Non conf." value={activeKpis.nonConformCount} color="text-status-nok" />
        <MetricChip icon={<Clock className="w-3.5 h-3.5 text-status-pending" />} label="En attente" value={pendingCount} color="text-status-pending" />
        <MetricChip icon={<TrendingUp className="w-3.5 h-3.5 text-white/40" />} label="Total" value={activeKpis.totalTests} color="text-white" />
      </div>
    </>
  );
}
