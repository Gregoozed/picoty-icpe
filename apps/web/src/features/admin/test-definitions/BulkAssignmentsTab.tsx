import { useState, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Check, AlertTriangle, CheckSquare, Square } from 'lucide-react';
import { api } from '../../../lib/api';

interface SiteEquipment {
  type: string;
  label: string | null;
}

interface SiteWithEquipment {
  id: string;
  name: string;
  entityId: string | null;
  equipments: SiteEquipment[];
}

interface PreviewRow {
  siteId: string;
  siteName: string;
  testDefinitionId: string;
  testName: string;
  periodStart: string;
  periodEnd: string;
  alreadyExists: boolean;
}

export function BulkAssignmentsTab() {
  const queryClient = useQueryClient();
  const [testDefId, setTestDefId] = useState('');
  const [entityId, setEntityId] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('');
  const [selectedSiteIds, setSelectedSiteIds] = useState<Set<string>>(new Set());
  const [preview, setPreview] = useState<PreviewRow[] | null>(null);
  const [newCount, setNewCount] = useState(0);
  const [existingCount, setExistingCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState('');

  // Load definitions for dropdown
  const { data: defsData } = useQuery({
    queryKey: ['test-definitions'],
    queryFn: () => api.get('/tests/definitions').then((r) => r.data),
    staleTime: 30_000,
  });
  const definitions: Array<{ id: string; name: string }> = defsData?.definitions ?? [];

  // Load reference data for entity filter
  const { data: refData } = useQuery({
    queryKey: ['test-reference-data'],
    queryFn: () => api.get('/tests/reference-data').then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  // Load sites with equipment (filtered by entity)
  const { data: sitesData, isLoading: sitesLoading } = useQuery({
    queryKey: ['sites-with-equipment', entityId, testDefId],
    queryFn: () => {
      const params = new URLSearchParams();
      if (entityId) params.set('entityId', entityId);
      if (testDefId) params.set('testDefinitionId', testDefId);
      const qs = params.toString();
      return api.get(`/tests/sites-with-equipment${qs ? `?${qs}` : ''}`).then((r) => r.data);
    },
    staleTime: 60_000,
  });
  const sites: SiteWithEquipment[] = sitesData?.sites ?? [];

  // Extract distinct equipment types from loaded sites
  const equipmentTypes = useMemo(() => {
    const types = new Set<string>();
    for (const s of sites) {
      for (const eq of s.equipments) types.add(eq.type);
    }
    return [...types].sort();
  }, [sites]);

  // Filter sites by equipment type
  const filteredSites = useMemo(() => {
    if (!equipmentFilter) return sites;
    return sites.filter((s) => s.equipments.some((eq) => eq.type === equipmentFilter));
  }, [sites, equipmentFilter]);

  const toggleSite = (id: string) => {
    const next = new Set(selectedSiteIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedSiteIds(next);
    setPreview(null);
    setResult(null);
  };

  const selectAll = () => {
    setSelectedSiteIds(new Set(filteredSites.map((s) => s.id)));
    setPreview(null);
    setResult(null);
  };

  const deselectAll = () => {
    setSelectedSiteIds(new Set());
    setPreview(null);
    setResult(null);
  };

  const handleEntityChange = (newEntityId: string) => {
    setEntityId(newEntityId);
    setSelectedSiteIds(new Set());
    setEquipmentFilter('');
    setPreview(null);
    setResult(null);
  };

  const handlePreview = async () => {
    if (selectedSiteIds.size === 0) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const body: Record<string, unknown> = { siteIds: [...selectedSiteIds] };
      if (testDefId) body.testDefinitionId = testDefId;
      const { data } = await api.post('/tests/definitions/preview-assignments', body);
      setPreview(data.preview);
      setNewCount(data.newCount);
      setExistingCount(data.existingCount);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Erreur lors de la prévisualisation';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const body: Record<string, unknown> = { siteIds: [...selectedSiteIds] };
      if (testDefId) body.testDefinitionId = testDefId;
      const { data } = await api.post('/tests/definitions/generate-assignments', body);
      setResult(data.created);
      setPreview(null);
      queryClient.invalidateQueries({ queryKey: ['pending-tests'] });
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message ?? 'Erreur lors de la génération';
      setError(message);
    } finally {
      setGenerating(false);
    }
  };

  const allFilteredSelected = filteredSites.length > 0 && filteredSites.every((s) => selectedSiteIds.has(s.id));

  return (
    <div className="space-y-5">
      {/* Step 1 — Filters */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">1. Choisir le test</h3>
        <select
          value={testDefId}
          onChange={(e) => { setTestDefId(e.target.value); setSelectedSiteIds(new Set()); setPreview(null); setResult(null); }}
          className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
        >
          <option value="">Toutes les définitions actives</option>
          {definitions.map((d) => (
            <option key={d.id} value={d.id}>{d.name}</option>
          ))}
        </select>
      </div>

      {/* Step 2 — Entity + Site selection */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">2. Sélectionner les sites</h3>

        <select
          value={entityId}
          onChange={(e) => handleEntityChange(e.target.value)}
          className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
        >
          <option value="">Toutes les entités</option>
          {(refData?.entities ?? []).map((e: { id: string; name: string }) => (
            <option key={e.id} value={e.id}>{e.name}</option>
          ))}
        </select>

        {/* Equipment filter chips */}
        {equipmentTypes.length > 0 && (
          <div className="space-y-1.5">
            <label className="block text-[11px] text-white/50">Filtrer par équipement</label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setEquipmentFilter('')}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                  !equipmentFilter ? 'bg-picoty-red text-white' : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
                }`}
              >
                Tous
              </button>
              {equipmentTypes.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setEquipmentFilter(equipmentFilter === type ? '' : type)}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                    equipmentFilter === type ? 'bg-picoty-red text-white' : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Select all / deselect all */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-white/40">
            {selectedSiteIds.size} site{selectedSiteIds.size > 1 ? 's' : ''} sélectionné{selectedSiteIds.size > 1 ? 's' : ''}
          </span>
          <button
            type="button"
            onClick={allFilteredSelected ? deselectAll : selectAll}
            className="text-[11px] font-medium text-picoty-red hover:text-picoty-red/80 transition-colors"
          >
            {allFilteredSelected ? 'Tout désélectionner' : 'Tout sélectionner'}
          </button>
        </div>

        {/* Site list */}
        {sitesLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-white/30" />
          </div>
        ) : filteredSites.length === 0 ? (
          <p className="text-sm text-white/40 text-center py-6">Aucun site</p>
        ) : (
          <div className="max-h-72 overflow-y-auto space-y-1 rounded-xl border border-white/5 p-1">
            {filteredSites.map((site) => {
              const selected = selectedSiteIds.has(site.id);
              const distinctTypes = [...new Set(site.equipments.map((eq) => eq.type))];
              return (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => toggleSite(site.id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors ${
                    selected ? 'bg-picoty-red/10 ring-1 ring-picoty-red/30' : 'hover:bg-white/[0.03]'
                  }`}
                >
                  {selected ? (
                    <CheckSquare className="w-4 h-4 text-picoty-red shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-white/20 shrink-0" />
                  )}
                  <span className="text-sm text-white truncate flex-1">{site.name}</span>
                  <div className="flex gap-1 shrink-0 flex-wrap justify-end">
                    {distinctTypes.map((type) => (
                      <span key={type} className="text-[9px] px-1.5 py-0.5 rounded bg-white/10 text-white/40">
                        {type}
                      </span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Step 3 — Preview + Generate */}
      <div className="space-y-3">
        <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">3. Générer</h3>
        <button
          type="button"
          onClick={handlePreview}
          disabled={loading || selectedSiteIds.size === 0}
          className="px-4 py-2 rounded-lg bg-white/10 text-white text-sm font-medium hover:bg-white/15 transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" /> : null}
          Aperçu ({selectedSiteIds.size} site{selectedSiteIds.size > 1 ? 's' : ''})
        </button>
      </div>

      {/* Error */}
      {error && (
        <p className="text-sm text-status-nok bg-status-nok/10 px-3 py-2 rounded-lg">{error}</p>
      )}

      {/* Success result */}
      {result !== null && (
        <div className="flex items-center gap-2 bg-status-ok/10 text-status-ok px-4 py-3 rounded-xl text-sm font-medium">
          <Check className="w-5 h-5" />
          {result} affectation{result > 1 ? 's' : ''} générée{result > 1 ? 's' : ''}
        </div>
      )}

      {/* Preview table */}
      {preview && (
        <div className="space-y-3">
          <div className="flex items-center gap-4 text-sm">
            <span className="text-white font-medium">{newCount} nouvelle{newCount > 1 ? 's' : ''}</span>
            {existingCount > 0 && (
              <span className="text-white/40">{existingCount} déjà existante{existingCount > 1 ? 's' : ''}</span>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto space-y-1 rounded-xl border border-white/5">
            {preview.length === 0 ? (
              <p className="text-sm text-white/40 text-center py-8">Aucune affectation à générer</p>
            ) : (
              preview.map((row, idx) => (
                <div
                  key={`${row.siteId}-${row.testDefinitionId}-${idx}`}
                  className={`flex items-center gap-3 px-3 py-2 text-sm ${
                    row.alreadyExists ? 'opacity-40' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-white truncate">{row.testName}</p>
                    <p className="text-[11px] text-white/40 truncate">{row.siteName}</p>
                  </div>
                  <span className="text-[11px] text-white/30 shrink-0">
                    {new Date(row.periodStart).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                    {' - '}
                    {new Date(row.periodEnd).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}
                  </span>
                  {row.alreadyExists && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40 shrink-0">Existe</span>
                  )}
                </div>
              ))
            )}
          </div>

          {newCount > 0 && (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="w-full py-2.5 rounded-xl bg-picoty-red text-white text-sm font-medium hover:bg-picoty-red/80 transition-colors disabled:opacity-50"
            >
              {generating ? (
                <Loader2 className="w-4 h-4 animate-spin inline mr-1.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 inline mr-1.5" />
              )}
              Générer {newCount} affectation{newCount > 1 ? 's' : ''}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
