import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const FREQ_CONFIG: Record<string, { label: string; className: string; dot: string }> = {
  weekly: { label: 'Hebdo', className: 'bg-blue-100 text-blue-700 border-transparent', dot: 'bg-blue-500' },
  monthly: { label: 'Mensuel', className: 'bg-amber-100 text-amber-700 border-transparent', dot: 'bg-amber-500' },
  quarterly: { label: 'Trimestriel', className: 'bg-emerald-100 text-emerald-700 border-transparent', dot: 'bg-emerald-500' },
  annual: { label: 'Annuel', className: 'bg-purple-100 text-purple-700 border-transparent', dot: 'bg-purple-500' },
};

interface FrequencyBadgeProps {
  frequency: string;
  size?: 'sm' | 'md';
}

export function FrequencyBadge({ frequency, size = 'sm' }: FrequencyBadgeProps) {
  const config = FREQ_CONFIG[frequency];
  if (!config) return null;

  return (
    <Badge
      variant="outline"
      className={cn(
        'font-semibold gap-1',
        config.className,
        size === 'sm' ? 'text-[10px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5',
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', config.dot)} />
      {config.label}
    </Badge>
  );
}

export function frequencyDotColor(frequency: string): string {
  return FREQ_CONFIG[frequency]?.dot ?? 'bg-gray-400';
}
