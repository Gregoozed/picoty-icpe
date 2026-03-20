type Status = 'completed_ok' | 'completed_nok' | 'pending' | 'overdue';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

const statusConfig: Record<Status, { label: string; bg: string; text: string }> = {
  completed_ok: { label: 'Conforme', bg: 'bg-status-ok-light', text: 'text-status-ok' },
  completed_nok: { label: 'Non conforme', bg: 'bg-status-nok-light', text: 'text-status-nok' },
  pending: { label: 'En attente', bg: 'bg-status-pending-light', text: 'text-status-pending' },
  overdue: { label: 'En retard', bg: 'bg-status-nok-light', text: 'text-status-nok' },
};

export function StatusBadge({ status, className = '' }: StatusBadgeProps) {
  const config = statusConfig[status];

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-sm font-medium ${config.bg} ${config.text} ${className}`}>
      {config.label}
    </span>
  );
}
