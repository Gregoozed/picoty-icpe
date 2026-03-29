import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, MapPin, Loader2 } from 'lucide-react';
import { api } from '../../../lib/api';
import type { TestRule } from './RuleBuilder';

interface ApplicabilityPreviewProps {
  rules: TestRule;
}

export function ApplicabilityPreview({ rules }: ApplicabilityPreviewProps) {
  const [expanded, setExpanded] = useState(false);

  const isValid = rules.type === 'always' || rules.type === 'per_rubrique'
    || (rules.type === 'equipment' && typeof rules.condition === 'object' && rules.condition.equipmentType)
    || (rules.type === 'energy' && typeof rules.condition === 'object' && (rules.condition.energyTypes?.length ?? 0) > 0)
    || (rules.type === 'operating_mode' && typeof rules.condition === 'object' && rules.condition.operatingMode);

  const { data, isLoading } = useQuery({
    queryKey: ['preview-applicability', JSON.stringify(rules)],
    queryFn: () => api.post('/tests/definitions/preview-applicability', { rules }).then((r) => r.data),
    enabled: !!isValid,
    staleTime: 30_000,
  });

  const sites: Array<{ id: string; name: string; region: string | null }> = data?.sites ?? [];
  const count = data?.count ?? 0;

  if (!isValid) {
    return (
      <div className="text-[11px] text-white/30 py-2">
        Complétez la règle pour voir les sites concernés
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="flex items-center gap-2 text-sm text-white/60 hover:text-white transition-colors w-full"
      >
        {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        <span className="flex-1 text-left">
          {isLoading ? 'Chargement...' : `Ce test s'appliquera à ${count} site${count > 1 ? 's' : ''}`}
        </span>
        {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
      </button>

      {expanded && !isLoading && (
        <div className="max-h-48 overflow-y-auto space-y-1 pl-6">
          {sites.map((s) => (
            <div key={s.id} className="flex items-center gap-2 text-[11px] text-white/50 py-0.5">
              <MapPin className="w-3 h-3 shrink-0 text-white/30" />
              <span className="truncate">{s.name}</span>
              {s.region && <span className="text-white/25 shrink-0">{s.region}</span>}
            </div>
          ))}
          {sites.length === 0 && (
            <p className="text-[11px] text-white/30">Aucun site ne correspond à cette règle</p>
          )}
        </div>
      )}
    </div>
  );
}
