import { useState, useEffect } from 'react';
import { X, Loader2, Trash2 } from 'lucide-react';
import { api } from '../../../lib/api';
import { RuleBuilder, type TestRule } from './RuleBuilder';
import { QuestionEditor, type QuestionItem } from './QuestionEditor';
import { ApplicabilityPreview } from './ApplicabilityPreview';

interface TestDefinitionData {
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

interface TestDefinitionPanelProps {
  definition: TestDefinitionData | null; // null = create mode
  onClose: () => void;
  onSaved: () => void;
}

export function TestDefinitionPanel({ definition, onClose, onSaved }: TestDefinitionPanelProps) {
  const isNew = !definition;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [frequency, setFrequency] = useState<'weekly' | 'monthly' | 'annual'>('monthly');
  const [startDate, setStartDate] = useState('');
  const [procedure, setProcedure] = useState('');
  const [rules, setRules] = useState<TestRule>({ type: 'always', condition: 'always' });
  const [questions, setQuestions] = useState<QuestionItem[]>([
    { label: '', expectedAnswer: 'Conforme' },
    { label: '', expectedAnswer: 'Conforme' },
  ]);

  const [isActive, setIsActive] = useState(true);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (definition) {
      setName(definition.name);
      setDescription(definition.description ?? '');
      setFrequency(definition.frequency);
      setStartDate(definition.startDate ?? '');
      setProcedure(definition.procedure ?? '');
      setRules(definition.rules);
      setIsActive(definition.isActive);
      const sorted = [...definition.questions].sort((a, b) => a.orderIndex - b.orderIndex);
      setQuestions(sorted.map((q) => ({ label: q.label, expectedAnswer: q.expectedAnswer })));
    }
  }, [definition?.id]);

  const isValid = name.trim().length > 0
    && questions.length >= 2 && questions.length <= 5
    && questions.every((q) => q.label.trim() && q.expectedAnswer.trim());

  const handleSave = async () => {
    if (!isValid) return;
    setSaving(true);
    setError('');
    try {
      if (isNew) {
        await api.post('/tests/definitions', {
          name: name.trim(),
          description: description.trim() || undefined,
          frequency,
          startDate: startDate || undefined,
          procedure: procedure.trim() || undefined,
          rules,
          questions: questions.map((q) => ({ label: q.label.trim(), expectedAnswer: q.expectedAnswer.trim() })),
        });
      } else {
        await api.put(`/tests/definitions/${definition.id}`, {
          name: name.trim(),
          description: description.trim() || null,
          frequency,
          startDate: startDate || null,
          procedure: procedure.trim() || null,
          rules,
          isActive,
        });
        // Update questions separately
        await api.put(`/tests/definitions/${definition.id}/questions`, {
          questions: questions.map((q) => ({ label: q.label.trim(), expectedAnswer: q.expectedAnswer.trim() })),
        });
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!definition) return;
    setDeleting(true);
    setError('');
    try {
      await api.delete(`/tests/definitions/${definition.id}`);
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message ?? 'Impossible de supprimer ce test');
      setShowDeleteConfirm(false);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-full sm:w-[640px] bg-surface-card z-50 shadow-xl ring-1 ring-white/10 flex flex-col animate-slide-in">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between shrink-0">
          <h2 className="text-lg font-semibold text-white">
            {isNew ? 'Nouveau test' : 'Modifier le test'}
          </h2>
          <button type="button" onClick={onClose} className="p-2 text-white/40 hover:text-white" aria-label="Fermer">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* General info */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider">Informations générales</h3>
            <div className="space-y-2">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nom du test *"
                className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
              />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Description (optionnel)"
                rows={2}
                className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 resize-none"
              />
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as typeof frequency)}
                className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
              >
                <option value="weekly">Hebdomadaire</option>
                <option value="monthly">Mensuel</option>
                <option value="annual">Annuel</option>
              </select>
              <div className="space-y-1">
                <label className="block text-[11px] text-white/50">
                  Date d'échéance (début du compteur)
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                />
                {!startDate && (
                  <p className="text-[11px] text-white/30">Si vide, le compteur démarre immédiatement</p>
                )}
              </div>
              <textarea
                value={procedure}
                onChange={(e) => setProcedure(e.target.value)}
                placeholder="Procédure / instructions (optionnel)"
                rows={3}
                className="w-full px-3 py-2 bg-surface-card border border-white/10 rounded-lg text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 resize-none"
              />
            </div>
          </section>

          {/* Rule builder */}
          <section>
            <RuleBuilder value={rules} onChange={setRules} />
          </section>

          {/* Questions */}
          <section>
            <QuestionEditor questions={questions} onChange={setQuestions} />
          </section>

          {/* Applicability preview */}
          <section>
            <h3 className="text-xs font-semibold text-white/40 uppercase tracking-wider mb-2">Aperçu</h3>
            <ApplicabilityPreview rules={rules} />
          </section>

          {/* Active toggle (edit mode only) */}
          {!isNew && (
            <section className="flex items-center justify-between py-2">
              <span className="text-sm text-white/60">Test actif</span>
              <button
                type="button"
                onClick={() => setIsActive(!isActive)}
                className={`relative w-10 h-6 rounded-full transition-colors ${isActive ? 'bg-status-ok' : 'bg-white/20'}`}
                aria-label={isActive ? 'Désactiver' : 'Activer'}
              >
                <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${isActive ? 'left-[18px]' : 'left-0.5'}`} />
              </button>
            </section>
          )}

          {/* Error */}
          {error && (
            <p className="text-sm text-status-nok bg-status-nok/10 px-3 py-2 rounded-lg">{error}</p>
          )}

          {/* Delete confirm */}
          {showDeleteConfirm && (
            <div className="bg-status-nok/5 border border-status-nok/20 rounded-xl p-4 space-y-3">
              <p className="text-sm text-white">Confirmer la suppression de ce test ?</p>
              <p className="text-[11px] text-white/40">Cette action est irréversible. Si le test a des affectations, désactivez-le plutôt.</p>
              <div className="flex gap-2">
                <button type="button" onClick={handleDelete} disabled={deleting} className="px-3 py-1.5 rounded-lg bg-status-nok text-white text-sm font-medium hover:bg-status-nok/80 disabled:opacity-50">
                  {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Supprimer'}
                </button>
                <button type="button" onClick={() => setShowDeleteConfirm(false)} className="px-3 py-1.5 rounded-lg bg-white/10 text-white/60 text-sm hover:bg-white/15">
                  Annuler
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#2a2a2a] flex items-center gap-2 shrink-0">
          {!isNew && (
            <button
              type="button"
              onClick={() => setShowDeleteConfirm(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-status-nok/70 hover:bg-status-nok/10 hover:text-status-nok transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              Supprimer
            </button>
          )}
          <div className="flex-1" />
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-white/60 hover:bg-white/5 transition-colors">
            Annuler
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!isValid || saving}
            className="px-4 py-2 rounded-lg text-sm font-medium bg-picoty-red text-white hover:bg-picoty-red/80 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Enregistrer'}
          </button>
        </div>
      </div>
    </>
  );
}
