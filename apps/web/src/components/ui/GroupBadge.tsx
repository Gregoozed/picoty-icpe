import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const COLORS = [
  'bg-blue-100 text-blue-700 border-transparent',
  'bg-emerald-100 text-emerald-700 border-transparent',
  'bg-purple-100 text-purple-700 border-transparent',
  'bg-amber-100 text-amber-700 border-transparent',
  'bg-rose-100 text-rose-700 border-transparent',
  'bg-cyan-100 text-cyan-700 border-transparent',
];

function hashSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) {
    h = ((h << 5) - h + slug.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

interface GroupBadgeProps {
  slug: string;
  label: string;
}

export function GroupBadge({ slug, label }: GroupBadgeProps) {
  const color = COLORS[hashSlug(slug) % COLORS.length];
  return (
    <Badge variant="outline" className={cn('text-xs rounded-md', color)}>
      {label}
    </Badge>
  );
}
