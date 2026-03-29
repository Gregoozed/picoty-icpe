import { Search } from 'lucide-react';
import { Pagination } from '../../components/ui/Pagination';
import { SiteDetailCard, SITES_PER_PAGE, type SiteConformity } from './conformity-utils';

interface SitesTableProps {
  sites: SiteConformity[];
  filteredSites: SiteConformity[];
  siteSearch: string;
  setSiteSearch: (v: string) => void;
  sitePage: number;
  setSitePage: (v: number) => void;
  filterSiteId: string | null;
  setFilterSiteId: (v: string | null) => void;
}

export function SitesTable({
  sites,
  filteredSites,
  siteSearch,
  setSiteSearch,
  sitePage,
  setSitePage,
  filterSiteId,
  setFilterSiteId,
}: SitesTableProps) {
  const searchedSites = siteSearch
    ? filteredSites.filter((s) =>
        s.name.toLowerCase().includes(siteSearch.toLowerCase()) ||
        (s.region ?? '').toLowerCase().includes(siteSearch.toLowerCase())
      )
    : filteredSites;
  const paginatedSites = searchedSites.slice((sitePage - 1) * SITES_PER_PAGE, sitePage * SITES_PER_PAGE);
  const totalSitePages = Math.ceil(searchedSites.length / SITES_PER_PAGE);

  return (
    <>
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
        <p className="text-sm text-white/60 text-center py-4">Aucun site trouvé</p>
      )}
      {totalSitePages > 1 && <Pagination page={sitePage} total={totalSitePages} onChange={setSitePage} />}
    </>
  );
}
