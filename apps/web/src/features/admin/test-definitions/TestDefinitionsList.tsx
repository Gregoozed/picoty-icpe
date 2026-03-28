import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Loader2 } from 'lucide-react';
import { FrequencyBadge } from '../../../components/ui/FrequencyBadge';
import { CardListSkeleton } from '../../../components/ui/PageSkeletons';
import { ErrorState } from '../../../components/ErrorState';
import { TestDefinitionPanel } from './TestDefinitionPanel';
import { ruleLabel } from './RuleBuilder';
import type { TestRule } from './RuleBuilder';
import { api } from '../../../lib/api';

interface DefinitionItem {
  id: string;
  name: string;
  description: string | null;
  frequency: 'weekly' | 'monthly' | 'annual';
  startDate: string | null;
  procedure: string | null;
  rules: TestRule;
  isActive: boolean;
  questions: Array<{ id: string; label: string; expectedAnswer: string; orderIndex: number }>;
}

export function TestDefinitionsList() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [filterFrequency, setFilterFrequency] = useState('');
  const [filterActive, setFilterActive] = useState<'' | 'active' | 'inactive'>('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['test-definitions'],
    queryFn: () => api.get('/tests/definitions?includeInactive=true').then((r) => r.data),
    staleTime: 30_000,
  });

  const definitions: DefinitionItem[] = data?.definitions ?? [];

  // Client-side filters
  let filtered = definitions;
  if (search) {
    const q = search.toLowerCase();
    filtered = filtered.filter((d) => d.name.toLowerCase().includes(q));
  }
  if (filterFrequency) filtered = filtered.filter((d) => d.frequency === filterFrequency);
  if (filterActive === 'active') filtered = filtered.filter((d) => d.isActive);
  if (filterActive === 'inactive') filtered = filtered.filter((d) => !d.isActive);

  const selectedDef = definitions.find((d) => d.id === selectedId) ?? null;

  const handleSaved = () => {
    queryClient.invalidateQueries({ queryKey: ['test-definitions'] });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <span className="text-sm text-white/40">{filtered.length} définition{filtered.length > 1 ? 's' : ''}</span>
        <button
          type="button"
          onClick={() => { setSelectedId(null); setCreating(true); }}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-picoty-red text-white text-sm font-medium hover:bg-picoty-red/80 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Nouveau test
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Rechercher une définition..."
          className="w-full pl-10 pr-4 py-2 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
        />
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-1.5">
        <FilterChip active={!filterFrequency} onClick={() => setFilterFrequency('')} label="Toutes" />
        <FilterChip active={filterFrequency === 'weekly'} onClick={() => setFilterFrequency(filterFrequency === 'weekly' ? '' : 'weekly')} label="Hebdo" color="bg-blue-500" />
        <FilterChip active={filterFrequency === 'monthly'} onClick={() => setFilterFrequency(filterFrequency === 'monthly' ? '' : 'monthly')} label="Mensuel" color="bg-amber-500" />
        <FilterChip active={filterFrequency === 'annual'} onClick={() => setFilterFrequency(filterFrequency === 'annual' ? '' : 'annual')} label="Annuel" color="bg-purple-500" />
        <span className="w-px h-6 bg-white/10 self-center" />
        <FilterChip active={filterActive === ''} onClick={() => setFilterActive('')} label="Tous" />
        <FilterChip active={filterActive === 'active'} onClick={() => setFilterActive(filterActive === 'active' ? '' : 'active')} label="Actifs" color="bg-status-ok" />
        <FilterChip active={filterActive === 'inactive'} onClick={() => setFilterActive(filterActive === 'inactive' ? '' : 'inactive')} label="Inactifs" color="bg-white/30" />
      </div>

      {/* List */}
      {isError ? (
        <ErrorState onRetry={refetch} />
      ) : isLoading ? (
        <CardListSkeleton count={6} />
      ) : filtered.length === 0 ? (
        <p className="text-sm text-white/60 text-center py-8">Aucune définition trouvée</p>
      ) : (
        <div className="space-y-1">
          {filtered.map((def) => (
            <button
              key={def.id}
              type="button"
              onClick={() => { setCreating(false); setSelectedId(def.id); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-surface-card border border-white/5 text-left hover:ring-1 hover:ring-picoty-red/30 transition-all"
            >
              {/* Active dot */}
              <span className={`w-2 h-2 rounded-full shrink-0 ${def.isActive ? 'bg-status-ok' : 'bg-white/20'}`} />

              {/* Name + rule + start date */}
              <div className="min-w-0 flex-1">
                <p className={`text-sm font-medium truncate ${def.isActive ? 'text-white' : 'text-white/40'}`}>{def.name}</p>
                <p className="text-[11px] text-white/30 truncate">
                  {ruleLabel(def.rules)}
                  {def.startDate && (
                    <span className="ml-2">
                      · à partir du {new Date(def.startDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}
                    </span>
                  )}
                </p>
              </div>

              {/* Question count */}
              <span className="text-[11px] text-white/30 shrink-0">{def.questions.length} Q</span>

              {/* Frequency badge */}
              <FrequencyBadge frequency={def.frequency} />

              {/* Inactive badge */}
              {!def.isActive && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40">Inactif</span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Panel */}
      {(selectedDef || creating) && (
        <TestDefinitionPanel
          definition={creating ? null : selectedDef}
          onClose={() => { setSelectedId(null); setCreating(false); }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}

function FilterChip({ active, onClick, label, color }: { active: boolean; onClick: () => void; label: string; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
        active
          ? `${color ?? 'bg-picoty-red'} text-white`
          : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
      }`}
    >
      {label}
    </button>
  );
}
