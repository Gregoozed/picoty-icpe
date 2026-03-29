import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Search, MapPin, Fuel, ChevronRight, Map as MapIcon, List } from 'lucide-react';
import { CardListSkeleton } from '../../components/ui/PageSkeletons';
import { SitesMapPage } from './SitesMapPage';
import { api } from '../../lib/api';
import { ErrorState } from '../../components/ErrorState';
import type { Site } from '../../types/sites';

export function SitesPage() {
  const [search, setSearch] = useState('');
  const [view, setView] = useState<'list' | 'map'>('list');
  const [entityFilter, setEntityFilter] = useState<string | null>(null);

  const { data: sitesData, isLoading: loading, isError, refetch } = useQuery({
    queryKey: ['sites'],
    queryFn: () => api.get('/sites').then(r => r.data),
    staleTime: 10 * 60_000,
  });
  const sites: Site[] = sitesData?.sites ?? [];

  // Unique entities for filter chips
  const entities = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sites) {
      if (s.entity) map.set(s.entity.id, s.entity.name);
    }
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [sites]);

  const filtered = sites.filter((s) => {
    if (entityFilter && s.entity?.id !== entityFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return s.name.toLowerCase().includes(q) ||
        (s.region ?? '').toLowerCase().includes(q) ||
        (s.address ?? '').toLowerCase().includes(q) ||
        (s.entity?.name ?? '').toLowerCase().includes(q);
    }
    return true;
  });

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold text-white">Mes sites</h1>
        <CardListSkeleton count={8} />
      </div>
    );
  }

  if (isError) return <ErrorState onRetry={refetch} />;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-white shrink-0">Mes sites</h1>
        <div className="flex items-center gap-2">
          <span className="text-sm text-white/40">{sites.length} sites</span>
          {/* View toggle */}
          <div className="flex bg-surface-card border border-white/10 rounded-lg p-0.5">
            <button
              type="button"
              onClick={() => setView('list')}
              className={`p-1.5 rounded-md transition-colors ${view === 'list' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}
              title="Vue liste"
              aria-label="Vue liste"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setView('map')}
              className={`p-1.5 rounded-md transition-colors ${view === 'map' ? 'bg-white/10 text-white' : 'text-white/40 hover:text-white/60'}`}
              title="Vue carte"
              aria-label="Vue carte"
            >
              <MapIcon className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {view === 'map' ? (
        <SitesMapPage />
      ) : (
        <>
          {/* Search + entity filter */}
          <div className="flex flex-col gap-2">
            {sites.length > 5 && (
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Rechercher un site, une region..."
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                />
              </div>
            )}
            {entities.length > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <MapPin className="w-3.5 h-3.5 text-white/30" />
                <button
                  type="button"
                  onClick={() => setEntityFilter(null)}
                  className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${!entityFilter ? 'bg-picoty-red text-white' : 'bg-white/5 text-white/50 hover:text-white/70'}`}
                >
                  Toutes
                </button>
                {entities.map(([id, name]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setEntityFilter(entityFilter === id ? null : id)}
                    className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${entityFilter === id ? 'bg-picoty-red text-white' : 'bg-white/5 text-white/50 hover:text-white/70'}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
          </div>

          {filtered.length === 0 ? (
            <p className="text-sm text-white/60 text-center py-8">
              {sites.length === 0 ? 'Aucun site assigné.' : 'Aucun site trouvé'}
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filtered.map((site) => (
                <Link
                  key={site.id}
                  to={`/sites/${site.id}`}
                  className="bg-surface-card rounded-xl p-4 border border-white/5 space-y-2 hover:ring-1 hover:ring-picoty-red/30 transition-all block"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{site.name}</p>
                      {site.address && (
                        <p className="text-xs text-white/40 mt-0.5 truncate flex items-center gap-1">
                          <MapPin className="w-3 h-3 shrink-0" />
                          {site.address}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {site.entity && (
                        <span className="text-[10px] font-medium text-cyan-400/70 bg-cyan-400/10 px-2 py-0.5 rounded-full">
                          {site.entity.name}
                        </span>
                      )}
                      {site.region && (
                        <span className="text-[10px] font-medium text-white/40 bg-white/5 px-2 py-0.5 rounded-full">
                          {site.region}
                        </span>
                      )}
                      <ChevronRight className="w-4 h-4 text-white/20" />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {site.energyTypes.map((e) => (
                      <span
                        key={e}
                        className="inline-flex items-center gap-1 px-2 py-0.5 bg-white/5 rounded text-[11px] font-medium text-white/60"
                      >
                        <Fuel className="w-3 h-3" />
                        {e}
                      </span>
                    ))}
                    {site.operatingMode === '24h' && (
                      <span className="inline-block px-2 py-0.5 bg-status-pending/10 rounded text-[11px] font-medium text-status-pending">
                        24h/24
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
