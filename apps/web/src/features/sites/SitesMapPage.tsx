import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import { DivIcon } from 'leaflet';
import { Link } from 'react-router-dom';
import { Fuel, ChevronRight } from 'lucide-react';
import { Loader2 } from 'lucide-react';
import { api } from '../../lib/api';
import type { Site } from '../../types/sites';
import 'leaflet/dist/leaflet.css';

// Custom Picoty red marker
function createMarkerIcon() {
  return new DivIcon({
    className: '',
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    popupAnchor: [0, -36],
    html: `<svg width="28" height="36" viewBox="0 0 28 36" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M14 0C6.268 0 0 6.268 0 14c0 10.5 14 22 14 22s14-11.5 14-22C28 6.268 21.732 0 14 0z" fill="#C8102E"/>
      <circle cx="14" cy="13" r="5.5" fill="white"/>
      <circle cx="14" cy="13" r="3" fill="#C8102E"/>
    </svg>`,
  });
}

export function SitesMapPage() {
  const { data: sitesData, isLoading } = useQuery({
    queryKey: ['sites'],
    queryFn: () => api.get('/sites').then(r => r.data),
    staleTime: 10 * 60_000,
  });
  const sites: Site[] = sitesData?.sites ?? [];

  const sitesWithCoords = useMemo(
    () => sites.filter((s): s is Site & { latitude: number; longitude: number } => s.latitude != null && s.longitude != null),
    [sites],
  );

  const markerIcon = useMemo(() => createMarkerIcon(), []);

  // France center
  const center: [number, number] = [46.6, 2.5];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-picoty-red" />
      </div>
    );
  }

  return (
    <div className="h-[calc(100dvh-80px)] sm:h-[calc(100dvh-32px)] relative rounded-2xl overflow-hidden border border-white/10">
      {/* Counter overlay */}
      <div className="absolute top-3 left-3 z-[1000] bg-surface-card/90 backdrop-blur-sm border border-white/10 rounded-xl px-3 py-2">
        <span className="text-sm font-medium text-white">{sitesWithCoords.length} sites</span>
      </div>

      <MapContainer
        center={center}
        zoom={6}
        className="h-full w-full"
        zoomControl={false}
        attributionControl={false}
        style={{ background: '#1a1a2e' }}
      >
        {/* Dark modern tile layer — CartoDB Dark Matter */}
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/">CARTO</a>'
        />

        {sitesWithCoords.map((site) => (
          <Marker key={site.id} position={[site.latitude, site.longitude]} icon={markerIcon}>
            <Popup className="picoty-popup" maxWidth={300} minWidth={240}>
              <div className="space-y-3 py-0.5">
                {/* Header with icon */}
                <div className="flex items-start gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#C8102E] to-[#a00d24] flex items-center justify-center shrink-0 shadow-sm">
                    <Fuel className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-bold text-[13px] text-gray-900 leading-tight">{site.name}</p>
                    {site.address && (
                      <p className="text-[11px] text-gray-400 mt-0.5 leading-snug">{site.address}</p>
                    )}
                  </div>
                </div>

                {/* Separator */}
                <div className="h-px bg-gray-100" />

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5">
                  {site.region && (
                    <span className="px-2 py-0.5 bg-blue-50 rounded-full text-[10px] font-semibold text-blue-600 tracking-wide">
                      {site.region}
                    </span>
                  )}
                  {site.energyTypes.map((e) => (
                    <span key={e} className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-50 border border-gray-100 rounded-full text-[10px] font-medium text-gray-500">
                      {e}
                    </span>
                  ))}
                  {site.operatingMode === '24h' && (
                    <span className="px-2 py-0.5 bg-amber-50 border border-amber-100 rounded-full text-[10px] font-semibold text-amber-600">
                      24h/24
                    </span>
                  )}
                </div>

                {/* CTA */}
                <Link
                  to={`/sites/${site.id}`}
                  className="flex items-center justify-center gap-1.5 w-full px-3 py-2 bg-gradient-to-r from-[#C8102E] to-[#e0132f] text-white rounded-xl text-xs font-semibold hover:from-[#a00d24] hover:to-[#c0102a] transition-all shadow-sm"
                >
                  Voir le site
                  <ChevronRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
