import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type TestStatus = 'completed_ok' | 'completed_nok' | 'pending' | 'pending_review' | 'overdue';

interface StatusBadgeProps {
  status: string;
  className?: string;
}

const statusConfig: Record<TestStatus, { label: string; className: string }> = {
  completed_ok: { label: 'Conforme', className: 'bg-emerald-100 text-emerald-700 border-transparent' },
  completed_nok: { label: 'Non conforme', className: 'bg-red-100 text-red-700 border-transparent' },
  pending: { label: 'En attente', className: 'bg-amber-100 text-amber-700 border-transparent' },
  pending_review: { label: 'A valider', className: 'bg-violet-100 text-violet-700 border-transparent' },
  overdue: { label: 'En retard', className: 'bg-red-100 text-red-700 border-transparent' },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status as TestStatus] ?? { label: status, className: 'bg-gray-100 text-gray-600 border-transparent' };

  return (
    <Badge variant="outline" className={cn('text-[11px]', config.className, className)}>
      {config.label}
    </Badge>
  );
}
