import type { DayTest } from '../../types/calendar';

interface CalendarGridProps {
  year: number;
  month: number; // 0-indexed
  days: Record<string, DayTest[]>;
  selectedDay: string | null;
  onSelectDay: (day: string) => void;
}

const DAY_NAMES = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

const statusDot: Record<string, string> = {
  completed_ok: 'bg-status-ok',
  completed_nok: 'bg-status-nok',
  overdue: 'bg-status-nok',
  pending: 'bg-status-pending',
};

export function CalendarGrid({ year, month, days, selectedDay, onSelectDay }: CalendarGridProps) {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const daysInMonth = lastDay.getDate();

  // Monday=0 offset
  let startOffset = firstDay.getDay() - 1;
  if (startOffset < 0) startOffset = 6;

  const today = new Date().toISOString().split('T')[0];
  const cells: (number | null)[] = [];

  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div>
      {/* Day name headers */}
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1 mb-0.5 sm:mb-1">
        {DAY_NAMES.map((d) => (
          <div key={d} className="text-center text-[10px] sm:text-xs font-medium text-picoty-gray-700 py-0.5 sm:py-1">
            {d}
          </div>
        ))}
      </div>

      {/* Day cells */}
      <div className="grid grid-cols-7 gap-0.5 sm:gap-1">
        {cells.map((dayNum, i) => {
          if (dayNum === null) {
            return <div key={`empty-${i}`} />;
          }

          const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
          const testsForDay = days[dateStr] ?? [];
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedDay;

          // Get unique statuses for dots
          const statuses = [...new Set(testsForDay.map((t) => t.status))];

          return (
            <button
              key={dateStr}
              type="button"
              onClick={() => onSelectDay(dateStr)}
              className={`rounded-md sm:rounded-lg flex flex-col items-center justify-center gap-0.5 text-xs sm:text-sm transition-colors h-[38px] sm:h-[44px] ${
                isSelected
                  ? 'bg-picoty-red text-white'
                  : isToday
                    ? 'bg-picoty-red/10 text-picoty-red font-bold'
                    : testsForDay.length > 0
                      ? 'bg-picoty-gray-50 hover:bg-picoty-gray-100 text-picoty-gray-900'
                      : 'text-picoty-gray-700 hover:bg-picoty-gray-50'
              }`}
            >
              <span>{dayNum}</span>
              {statuses.length > 0 && (
                <div className="flex gap-0.5">
                  {statuses.slice(0, 3).map((s) => (
                    <span
                      key={s}
                      className={`w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full ${isSelected ? 'bg-white/80' : (statusDot[s] ?? 'bg-picoty-gray-700')}`}
                    />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
