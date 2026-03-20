import { useState, useEffect } from 'react';
import { Card } from '../../components/ui/Card';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { api } from '../../lib/api';

interface TestAssignment {
  id: string;
  status: string;
  dueDate: string;
  periodStart: string;
  periodEnd: string;
  testDefinition: { name: string; frequency: string };
  site: { id: string; name: string };
}

export function DashboardPage() {
  const [tests, setTests] = useState<TestAssignment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tests/my-tests')
      .then(({ data }) => setTests(data.tests))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const overdue = tests.filter((t) => t.status === 'overdue');
  const pending = tests.filter((t) => t.status === 'pending');

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin w-8 h-8 border-4 border-picoty-red border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-picoty-gray-900">Tableau de bord</h1>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <Card className="text-center">
          <p className="text-3xl font-bold text-picoty-gray-900">{tests.length}</p>
          <p className="text-sm text-picoty-gray-700 mt-1">Tests a realiser</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-status-nok">{overdue.length}</p>
          <p className="text-sm text-picoty-gray-700 mt-1">En retard</p>
        </Card>
        <Card className="text-center">
          <p className="text-3xl font-bold text-status-pending">{pending.length}</p>
          <p className="text-sm text-picoty-gray-700 mt-1">En attente</p>
        </Card>
      </div>

      {/* Overdue tests */}
      {overdue.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-picoty-gray-900 mb-3">Tests en retard</h2>
          <div className="space-y-3">
            {overdue.map((test) => (
              <TestCard key={test.id} test={test} />
            ))}
          </div>
        </div>
      )}

      {/* Pending tests */}
      <div>
        <h2 className="text-lg font-semibold text-picoty-gray-900 mb-3">Tests a realiser</h2>
        {pending.length === 0 ? (
          <Card>
            <p className="text-picoty-gray-700 text-center py-4">
              Aucun test en attente. Tout est a jour !
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {pending.map((test) => (
              <TestCard key={test.id} test={test} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TestCard({ test }: { test: TestAssignment }) {
  const frequencyLabel: Record<string, string> = {
    weekly: 'Hebdomadaire',
    monthly: 'Mensuel',
    annual: 'Annuel',
  };

  return (
    <Card className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="font-medium text-picoty-gray-900 truncate">{test.testDefinition.name}</p>
        <p className="text-sm text-picoty-gray-700 mt-0.5">{test.site.name}</p>
        <p className="text-xs text-picoty-gray-700 mt-0.5">
          {frequencyLabel[test.testDefinition.frequency] ?? test.testDefinition.frequency}
          {' — Echéance : '}
          {new Date(test.dueDate).toLocaleDateString('fr-FR')}
        </p>
      </div>
      <StatusBadge status={test.status as 'pending' | 'overdue'} />
    </Card>
  );
}
