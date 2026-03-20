import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { api } from '../../lib/api';

interface Site {
  id: string;
  name: string;
  address: string | null;
  region: string | null;
  operatingMode: string;
  energyTypes: string[];
}

export function SitesPage() {
  const [sites, setSites] = useState<Site[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/sites')
      .then(({ data }) => setSites(data.sites))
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-picoty-gray-900">Mes sites</h1>

      {sites.length === 0 ? (
        <Card>
          <p className="text-picoty-gray-700 text-center py-8">
            Aucun site assigné.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {sites.map((site) => (
            <Card key={site.id}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-picoty-gray-900">{site.name}</p>
                  {site.address && (
                    <p className="text-sm text-picoty-gray-700 mt-0.5">{site.address}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {site.energyTypes.map((e) => (
                      <span
                        key={e}
                        className="inline-block px-2 py-0.5 bg-picoty-gray-50 border border-picoty-gray-100 rounded text-xs font-medium text-picoty-gray-700"
                      >
                        {e}
                      </span>
                    ))}
                    {site.operatingMode === '24h' && (
                      <span className="inline-block px-2 py-0.5 bg-status-pending-light rounded text-xs font-medium text-status-pending">
                        24h/24
                      </span>
                    )}
                  </div>
                </div>
                {site.region && (
                  <span className="text-xs text-picoty-gray-700 shrink-0">{site.region}</span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
