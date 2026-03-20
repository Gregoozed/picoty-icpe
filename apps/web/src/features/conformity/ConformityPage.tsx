import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../lib/api';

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

export function ConformityPage() {
  const [kpis, setKpis] = useState<KPIs | null>(null);
  const [sites, setSites] = useState<SiteConformity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/conformity/dashboard')
      .then(({ data }) => {
        setKpis(data.kpis);
        setSites(data.sites);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin w-8 h-8 border-4 border-picoty-red border-t-transparent rounded-full" />
      </div>
    );
  }

  const statusColor = {
    ok: 'bg-status-ok',
    nok: 'bg-status-nok',
    pending: 'bg-status-pending',
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-picoty-gray-900">Tableau de conformité</h1>

      {/* KPIs */}
      {kpis && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="text-center">
            <p className="text-3xl font-bold text-picoty-gray-900">{kpis.totalSites}</p>
            <p className="text-sm text-picoty-gray-700 mt-1">Sites</p>
          </Card>
          <Card className="text-center">
            <p className="text-3xl font-bold text-status-ok">{kpis.conformityRate}%</p>
            <p className="text-sm text-picoty-gray-700 mt-1">Conformité</p>
          </Card>
          <Card className="text-center">
            <p className="text-3xl font-bold text-status-nok">{kpis.overdueCount}</p>
            <p className="text-sm text-picoty-gray-700 mt-1">En retard</p>
          </Card>
          <Card className="text-center">
            <p className="text-3xl font-bold text-status-nok">{kpis.nonConformCount}</p>
            <p className="text-sm text-picoty-gray-700 mt-1">Non conformes</p>
          </Card>
        </div>
      )}

      {/* Site list */}
      <div className="space-y-3">
        {sites.map((site) => (
          <Card key={site.id} className="flex items-center gap-4">
            <div className={`w-3 h-3 rounded-full shrink-0 ${statusColor[site.globalStatus]}`} />
            <div className="flex-1 min-w-0">
              <p className="font-medium text-picoty-gray-900 truncate">{site.name}</p>
              <p className="text-xs text-picoty-gray-700">{site.region}</p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-lg font-bold text-picoty-gray-900">{site.conformityRate}%</p>
              <p className="text-xs text-picoty-gray-700">
                {site.stats.ok}/{site.stats.total} réalisés
              </p>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
