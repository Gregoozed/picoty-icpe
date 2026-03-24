import { X } from 'lucide-react';
import { StatusBadge } from '../../components/ui/StatusBadge';
import type { DayTest } from '../../types/calendar';

interface DayDetailProps {
  day: string;
  tests: DayTest[];
  onClose: () => void;
}

export function DayDetail({ day, tests, onClose }: DayDetailProps) {
  const dateLabel = new Date(day + 'T00:00:00').toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 sm:relative sm:inset-auto">
      {/* Backdrop (mobile only) */}
      <div className="fixed inset-0 bg-black/30 sm:hidden" onClick={onClose} />

      {/* Sheet */}
      <div className="relative bg-surface-card rounded-t-[20px] sm:rounded-[20px] max-h-[60vh] flex flex-col">
        {/* Handle + header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#2a2a2a]">
          <div>
            <div className="w-8 h-1 bg-white/20 rounded-full mx-auto mb-2 sm:hidden" />
            <h3 className="font-semibold text-white capitalize">{dateLabel}</h3>
            <p className="text-xs text-white/60">{tests.length} test{tests.length > 1 ? 's' : ''}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-white/60 hover:text-picoty-red transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Test list */}
        <div className="overflow-y-auto flex-1 p-4 space-y-3">
          {tests.length === 0 ? (
            <p className="text-sm text-white/60 text-center py-4">Aucun test ce jour</p>
          ) : (
            tests.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{t.testName}</p>
                  <p className="text-xs text-white/60">{t.siteName}</p>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
