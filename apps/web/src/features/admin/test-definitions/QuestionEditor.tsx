import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';

export interface QuestionItem {
  label: string;
  expectedAnswer: string;
}

interface QuestionEditorProps {
  questions: QuestionItem[];
  onChange: (questions: QuestionItem[]) => void;
}

export function QuestionEditor({ questions, onChange }: QuestionEditorProps) {
  const add = () => {
    if (questions.length >= 5) return;
    onChange([...questions, { label: '', expectedAnswer: 'Conforme' }]);
  };

  const remove = (idx: number) => {
    if (questions.length <= 2) return;
    onChange(questions.filter((_, i) => i !== idx));
  };

  const update = (idx: number, field: keyof QuestionItem, value: string) => {
    const next = [...questions];
    next[idx] = { ...next[idx], [field]: value };
    onChange(next);
  };

  const move = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    const next = [...questions];
    [next[idx], next[target]] = [next[target], next[idx]];
    onChange(next);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">
          Questions ({questions.length}/5)
        </h3>
        <button
          type="button"
          onClick={add}
          disabled={questions.length >= 5}
          className="flex items-center gap-1 text-[11px] font-medium text-picoty-red hover:text-picoty-red/80 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
          aria-label="Ajouter une question"
        >
          <Plus className="w-3.5 h-3.5" />
          Ajouter
        </button>
      </div>

      {questions.map((q, idx) => (
        <div key={idx} className="bg-white/[0.03] rounded-xl p-3 space-y-2 border border-white/5">
          <div className="flex items-center justify-between gap-2">
            <span className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center shrink-0 text-[11px] font-bold text-white/50">
              {idx + 1}
            </span>
            <div className="flex items-center gap-0.5">
              <button type="button" onClick={() => move(idx, -1)} disabled={idx === 0} className="p-1 text-white/30 hover:text-white disabled:opacity-20" aria-label="Monter">
                <ChevronUp className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => move(idx, 1)} disabled={idx === questions.length - 1} className="p-1 text-white/30 hover:text-white disabled:opacity-20" aria-label="Descendre">
                <ChevronDown className="w-3.5 h-3.5" />
              </button>
              <button type="button" onClick={() => remove(idx)} disabled={questions.length <= 2} className="p-1 text-white/30 hover:text-status-nok disabled:opacity-20" aria-label="Supprimer la question">
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
          <input
            type="text"
            value={q.label}
            onChange={(e) => update(idx, 'label', e.target.value)}
            placeholder="Intitulé de la question"
            className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          />
          <select
            value={q.expectedAnswer}
            onChange={(e) => update(idx, 'expectedAnswer', e.target.value)}
            className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          >
            <option value="Conforme">Conforme / Non conforme</option>
            <option value="Oui">Oui / Non</option>
          </select>
        </div>
      ))}

      {questions.length < 2 && (
        <p className="text-[11px] text-status-nok">Minimum 2 questions requises</p>
      )}
    </div>
  );
}
