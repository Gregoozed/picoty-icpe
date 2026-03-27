import { useState, useMemo, type ReactNode } from 'react';
import { Check } from 'lucide-react';

// ─── Shared types ───────────────────────────────────────────────────

export interface SiteEntity {
  id: string;
  name: string;
  slug: string;
}

export interface SiteConformity {
  id: string;
  name: string;
  region: string | null;
  entity: SiteEntity | null;
  globalStatus: 'ok' | 'nok' | 'pending';
  conformityRate: number;
  stats: { total: number; ok: number; nok: number; pending: number; overdue: number };
}

export interface KPIs {
  totalSites: number;
  totalTests: number;
  completedCount: number;
  conformityRate: number;
  overdueCount: number;
  nonConformCount: number;
}

export interface ChartPoint {
  month: string;
  completed: number;
  total: number;
  ok: number;
  nok: number;
  overdue: number;
  pending: number;
}

export interface EntitySynthItem {
  entity: SiteEntity | null;
  total: number;
  ok: number;
  nok: number;
  pending: number;
  overdue: number;
  siteCount: number;
}

export type Tab = 'synthese' | 'sites' | 'analyse' | 'export';

export const SITES_PER_PAGE = 20;

export const MONTH_LABELS: Record<string, string> = {
  '01': 'Jan', '02': 'Fev', '03': 'Mar', '04': 'Avr', '05': 'Mai', '06': 'Juin',
  '07': 'Juil', '08': 'Aou', '09': 'Sep', '10': 'Oct', '11': 'Nov', '12': 'Dec',
};

// ─── RingGauge ──────────────────────────────────────────────────────

interface RingGaugeProps {
  value: number;
  size: number;
  color: string;
}

export function RingGauge({ value, size, color }: RingGaugeProps) {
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

// ─── MetricChip ─────────────────────────────────────────────────────

interface MetricChipProps {
  icon: ReactNode;
  label: string;
  value: number;
  color: string;
}

export function MetricChip({ icon, label, value, color }: MetricChipProps) {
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

// ─── StatusCard ─────────────────────────────────────────────────────

interface StatusCardProps {
  label: string;
  count: number;
  total: number;
  color: string;
}

export function StatusCard({ label, count, total, color }: StatusCardProps) {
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

// ─── SiteCard ───────────────────────────────────────────────────────

interface SiteCardProps {
  site: SiteConformity;
}

export function SiteCard({ site }: SiteCardProps) {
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

// ─── SiteDetailCard ─────────────────────────────────────────────────

interface SiteDetailCardProps {
  site: SiteConformity;
  selected?: boolean;
  onClick?: () => void;
}

export function SiteDetailCard({ site, selected, onClick }: SiteDetailCardProps) {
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

// ─── ReportCard ─────────────────────────────────────────────────────

interface ReportCardProps {
  icon: ReactNode;
  iconBg: string;
  title: string;
  description: string;
  tags: string[];
  onClick: () => void;
}

export function ReportCard({ icon, iconBg, title, description, tags, onClick }: ReportCardProps) {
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

// ─── SheetToggle ────────────────────────────────────────────────────

interface SheetToggleProps {
  icon: ReactNode;
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}

export function SheetToggle({ icon, label, checked, onChange }: SheetToggleProps) {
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
