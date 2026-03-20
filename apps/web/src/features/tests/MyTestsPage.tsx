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

export function MyTestsPage() {
  const [tests, setTests] = useState<TestAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);

  const fetchTests = () => {
    setLoading(true);
    api.get('/tests/my-tests')
      .then(({ data }) => setTests(data.tests))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchTests(); }, []);

  const handleComplete = async (testId: string, isConform: boolean) => {
    setCompleting(testId);
    try {
      await api.post(`/tests/${testId}/complete`, {
        controlDate: new Date().toISOString(),
        isConform,
        comment: null,
      });
      fetchTests();
    } catch {
      // Error handled by interceptor
    } finally {
      setCompleting(null);
    }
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
          {tests.map((test) => (
            <Card key={test.id} className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-picoty-gray-900">{test.testDefinition.name}</p>
                  <p className="text-sm text-picoty-gray-700">{test.site.name}</p>
                </div>
                <StatusBadge status={test.status as 'pending' | 'overdue'} />
              </div>

              {test.testDefinition.procedure && (
                <div className="bg-picoty-gray-50 rounded-lg p-3 text-sm text-picoty-gray-700 whitespace-pre-line">
                  {test.testDefinition.procedure}
                </div>
              )}

              <p className="text-xs text-picoty-gray-700">
                Periode : {new Date(test.periodStart).toLocaleDateString('fr-FR')} — {new Date(test.periodEnd).toLocaleDateString('fr-FR')}
              </p>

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
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
