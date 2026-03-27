import { useState, useMemo } from 'react';
import { MONTH_LABELS, type ChartPoint, type SiteConformity, type EntitySynthItem } from './conformity-utils';

// ─── Monthly Stacked Bar Chart ──────────────────────────────────────

interface MonthlyBarChartProps {
  data: ChartPoint[];
}

export function MonthlyBarChart({ data }: MonthlyBarChartProps) {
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

interface StatusDonutProps {
  ok: number;
  nok: number;
  pending: number;
  overdue: number;
}

export function StatusDonut({ ok, nok, pending, overdue }: StatusDonutProps) {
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

interface EntityBarChartProps {
  data: EntitySynthItem[];
}

export function EntityBarChart({ data }: EntityBarChartProps) {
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

interface SiteBarChartProps {
  sites: SiteConformity[];
}

export function SiteBarChart({ sites }: SiteBarChartProps) {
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
