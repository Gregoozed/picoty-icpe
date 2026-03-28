import { useQuery } from '@tanstack/react-query';
import { api } from '../../../lib/api';

export interface TestRule {
  type: 'always' | 'per_rubrique' | 'equipment' | 'energy' | 'operating_mode';
  condition?: 'always' | {
    equipmentType?: string;
    installDateAfter?: string;
    operatingMode?: string;
    energyTypes?: string[];
  };
}

interface ReferenceData {
  equipmentTypes: string[];
  energyTypes: string[];
  operatingModes: string[];
  entities: { id: string; name: string }[];
  regions: string[];
}

interface RuleBuilderProps {
  value: TestRule;
  onChange: (rule: TestRule) => void;
}

const RULE_LABELS: Record<TestRule['type'], string> = {
  always: 'Tous les sites',
  per_rubrique: 'Sites avec rubriques ICPE',
  equipment: "Par type d'équipement",
  energy: "Par type d'énergie",
  operating_mode: "Par mode d'exploitation",
};

export function ruleLabel(rule: TestRule): string {
  return RULE_LABELS[rule.type] ?? rule.type;
}

export function RuleBuilder({ value, onChange }: RuleBuilderProps) {
  const { data: refData } = useQuery<ReferenceData>({
    queryKey: ['test-reference-data'],
    queryFn: () => api.get('/tests/reference-data').then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const condition = typeof value.condition === 'object' ? value.condition : {};

  const handleTypeChange = (type: TestRule['type']) => {
    if (type === 'always' || type === 'per_rubrique') {
      onChange({ type, condition: 'always' });
    } else if (type === 'equipment') {
      onChange({ type, condition: { equipmentType: '' } });
    } else if (type === 'energy') {
      onChange({ type, condition: { energyTypes: [] } });
    } else if (type === 'operating_mode') {
      onChange({ type, condition: { operatingMode: 'standard' } });
    }
  };

  return (
    <div className="space-y-3">
      <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">Règle d'applicabilité</h3>

      <select
        value={value.type}
        onChange={(e) => handleTypeChange(e.target.value as TestRule['type'])}
        className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
      >
        {Object.entries(RULE_LABELS).map(([key, label]) => (
          <option key={key} value={key}>{label}</option>
        ))}
      </select>

      {/* Equipment fields */}
      {value.type === 'equipment' && (
        <div className="space-y-2 pl-3 border-l-2 border-white/10">
          <label className="block text-[11px] text-white/50">Type d'équipement</label>
          <select
            value={condition.equipmentType ?? ''}
            onChange={(e) => onChange({ ...value, condition: { ...condition, equipmentType: e.target.value } })}
            className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          >
            <option value="">Sélectionner un type</option>
            {(refData?.equipmentTypes ?? []).map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <label className="block text-[11px] text-white/50">Installé après le (optionnel)</label>
          <input
            type="date"
            value={condition.installDateAfter ?? ''}
            onChange={(e) => onChange({ ...value, condition: { ...condition, installDateAfter: e.target.value || undefined } })}
            className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          />
        </div>
      )}

      {/* Energy fields */}
      {value.type === 'energy' && (
        <div className="space-y-2 pl-3 border-l-2 border-white/10">
          <label className="block text-[11px] text-white/50">Types d'énergie</label>
          <div className="flex flex-wrap gap-2">
            {(refData?.energyTypes ?? []).map((e) => {
              const selected = (condition.energyTypes ?? []).includes(e);
              return (
                <button
                  key={e}
                  type="button"
                  onClick={() => {
                    const current = condition.energyTypes ?? [];
                    const next = selected ? current.filter((x) => x !== e) : [...current, e];
                    onChange({ ...value, condition: { ...condition, energyTypes: next } });
                  }}
                  className={`px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
                    selected ? 'bg-picoty-red text-white' : 'bg-white/10 text-white/60 hover:ring-1 hover:ring-picoty-red/30'
                  }`}
                >
                  {e}
                </button>
              );
            })}
          </div>
          {(condition.energyTypes ?? []).length === 0 && (
            <p className="text-[11px] text-status-nok">Sélectionnez au moins un type d'énergie</p>
          )}
        </div>
      )}

      {/* Operating mode fields */}
      {value.type === 'operating_mode' && (
        <div className="space-y-2 pl-3 border-l-2 border-white/10">
          <label className="block text-[11px] text-white/50">Mode d'exploitation</label>
          <select
            value={condition.operatingMode ?? 'standard'}
            onChange={(e) => onChange({ ...value, condition: { ...condition, operatingMode: e.target.value } })}
            className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          >
            <option value="standard">Standard</option>
            <option value="24h">24h/24</option>
          </select>
        </div>
      )}
    </div>
  );
}
