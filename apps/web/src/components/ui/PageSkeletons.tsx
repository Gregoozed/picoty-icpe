import { Skeleton } from '@/components/ui/skeleton';

/** Skeleton for a KPI card grid (e.g. Dashboard, Conformity) */
export function KpiGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className={`grid grid-cols-2 sm:grid-cols-${count} gap-3`}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-surface-card rounded-[20px] p-5 flex flex-col items-center gap-2">
          <Skeleton className="h-10 w-20 bg-white/10" />
          <Skeleton className="h-3 w-16 bg-white/10" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for a list of card rows */
export function CardListSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-surface-card rounded-[20px] p-4 flex items-center gap-4">
          <Skeleton className="w-10 h-10 rounded-lg bg-white/10 shrink-0" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4 bg-white/10" />
            <Skeleton className="h-3 w-1/2 bg-white/10" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full bg-white/10" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton for a chart area */
export function ChartSkeleton() {
  return (
    <div className="bg-surface-card rounded-[20px] p-5 space-y-4">
      <Skeleton className="h-4 w-40 bg-white/10" />
      <Skeleton className="h-48 w-full bg-white/10 rounded-lg" />
    </div>
  );
}

/** Full-page skeleton for dashboard */
export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-10 w-64 bg-white/10" />
      <KpiGridSkeleton count={4} />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface-card rounded-[20px] p-5 space-y-4">
          <Skeleton className="h-5 w-32 bg-white/10" />
          <Skeleton className="h-12 w-full bg-white/10 rounded-xl" />
          <Skeleton className="h-12 w-full bg-white/10 rounded-xl" />
        </div>
        <CardListSkeleton count={4} />
      </div>
    </div>
  );
}

/** Skeleton for conformity page */
export function ConformitySkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-56 bg-white/10" />
      <KpiGridSkeleton count={3} />
      <KpiGridSkeleton count={4} />
      <ChartSkeleton />
      <CardListSkeleton count={4} />
    </div>
  );
}

/** Skeleton for document tree */
export function DocumentTreeSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48 bg-white/10" />
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        <div className="sm:col-span-2 bg-surface-card rounded-[20px] p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full bg-white/10 rounded-lg" />
          ))}
        </div>
        <div className="sm:col-span-3 bg-surface-card rounded-[20px] p-5 space-y-4">
          <Skeleton className="h-6 w-40 bg-white/10" />
          <Skeleton className="h-2 w-full bg-white/10 rounded-full" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="w-7 h-7 rounded-full bg-white/10" />
              <Skeleton className="h-4 flex-1 bg-white/10" />
              <Skeleton className="w-10 h-10 rounded-lg bg-white/10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
