import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../lib/api';

interface TestAssignment {
  id: string;
  status: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  controlDate: string | null;
  isConform: boolean | null;
  comment: string | null;
  testDefinition: { name: string; frequency: string; procedure: string | null };
  site: { id: string; name: string };
}

function toLocalDate(d: Date): string {
  return d.toISOString().split('T')[0]!;
}

export function MyTestsPage() {
  const [tests, setTests] = useState<TestAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [completing, setCompleting] = useState<string | null>(null);
  const [formState, setFormState] = useState<Record<string, { date: string; comment: string }>>({});

  const fetchTests = () => {
    setLoading(true);
    api.get('/tests/my-tests')
      .then(({ data }) => setTests(data.tests))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchTests(); }, []);

  const getForm = (testId: string) =>
    formState[testId] ?? { date: toLocalDate(new Date()), comment: '' };

  const updateForm = (testId: string, field: 'date' | 'comment', value: string) => {
    setFormState((prev) => ({
      ...prev,
      [testId]: { ...getForm(testId), [field]: value },
    }));
  };

  const handleComplete = async (testId: string, isConform: boolean) => {
    const form = getForm(testId);
    setCompleting(testId);
    try {
      await api.post(`/tests/${testId}/complete`, {
        controlDate: new Date(form.date).toISOString(),
        isConform,
        comment: form.comment || undefined,
      });
      setExpandedId(null);
      fetchTests();
    } catch {
      // handled by interceptor
    } finally {
      setCompleting(null);
    }
  };

  const frequencyLabel: Record<string, string> = {
    weekly: 'Hebdomadaire',
    monthly: 'Mensuel',
    annual: 'Annuel',
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin w-8 h-8 border-4 border-picoty-red border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-picoty-gray-900">Mes tests</h1>

      {tests.length === 0 ? (
        <Card>
          <p className="text-picoty-gray-700 text-center py-8">
            Aucun test en attente. Tout est a jour !
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {tests.map((test) => {
            const isExpanded = expandedId === test.id;
            const form = getForm(test.id);

            return (
              <Card key={test.id} className="space-y-3">
                {/* Header — clickable to expand */}
                <button
                  type="button"
                  className="w-full flex items-start justify-between gap-3 text-left"
                  onClick={() => setExpandedId(isExpanded ? null : test.id)}
                >
                  <div>
                    <p className="font-semibold text-picoty-gray-900">{test.testDefinition.name}</p>
                    <p className="text-sm text-picoty-gray-700">{test.site.name}</p>
                    <p className="text-xs text-picoty-gray-700 mt-0.5">
                      {frequencyLabel[test.testDefinition.frequency] ?? test.testDefinition.frequency}
                      {' — '}
                      {new Date(test.periodStart).toLocaleDateString('fr-FR')} au {new Date(test.periodEnd).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <StatusBadge status={test.status as 'pending' | 'overdue'} />
                </button>

                {/* Expanded form */}
                {isExpanded && (
                  <div className="space-y-3 pt-2 border-t border-picoty-gray-100">
                    {/* Procedure */}
                    {test.testDefinition.procedure && (
                      <div className="bg-picoty-gray-50 rounded-lg p-3 text-sm text-picoty-gray-700 whitespace-pre-line">
                        {test.testDefinition.procedure}
                      </div>
                    )}

                    {/* Date de contrôle */}
                    <div>
                      <label htmlFor={`date-${test.id}`} className="block text-sm font-medium text-picoty-gray-700 mb-1">
                        Date de contrôle
                      </label>
                      <input
                        id={`date-${test.id}`}
                        type="date"
                        value={form.date}
                        min={test.periodStart.split('T')[0]}
                        max={test.periodEnd.split('T')[0]}
                        onChange={(e) => updateForm(test.id, 'date', e.target.value)}
                        className="w-full px-3 py-2.5 rounded-lg border border-picoty-gray-100 focus:outline-none focus:ring-2 focus:ring-picoty-red/50 text-base"
                      />
                    </div>

                    {/* Commentaire */}
                    <div>
                      <label htmlFor={`comment-${test.id}`} className="block text-sm font-medium text-picoty-gray-700 mb-1">
                        Commentaire (optionnel)
                      </label>
                      <textarea
                        id={`comment-${test.id}`}
                        value={form.comment}
                        onChange={(e) => updateForm(test.id, 'comment', e.target.value)}
                        rows={2}
                        placeholder="Observations, remarques..."
                        className="w-full px-3 py-2.5 rounded-lg border border-picoty-gray-100 focus:outline-none focus:ring-2 focus:ring-picoty-red/50 text-base resize-none"
                      />
                    </div>

                    {/* Actions */}
                    <div className="flex gap-3">
                      <Button
                        size="lg"
                        className="flex-1"
                        loading={completing === test.id}
                        onClick={() => handleComplete(test.id, true)}
                      >
                        Conforme
                      </Button>
                      <Button
                        variant="danger"
                        size="lg"
                        className="flex-1"
                        loading={completing === test.id}
                        onClick={() => handleComplete(test.id, false)}
                      >
                        Non conforme
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
