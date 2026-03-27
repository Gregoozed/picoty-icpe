import { useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';

const MONTHS = ['Jan', 'Fev', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Aou', 'Sep', 'Oct', 'Nov', 'Dec'];

interface MonthPickerProps {
  value: string; // "2026-03"
  onChange: (value: string) => void;
  className?: string;
}

export function MonthPicker({ value, onChange, className }: MonthPickerProps) {
  const [year, month] = value.split('-').map(Number);
  const [viewYear, setViewYear] = useState(year ?? new Date().getFullYear());
  const [open, setOpen] = useState(false);

  const selectedMonth = month ? month - 1 : 0;
  const selectedYear = year ?? new Date().getFullYear();

  const label = `${MONTHS[selectedMonth]} ${selectedYear}`;

  const handleSelect = (m: number) => {
    const val = `${viewYear}-${String(m + 1).padStart(2, '0')}`;
    onChange(val);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={`flex items-center gap-2 px-3 py-2 bg-surface-elevated border border-white/10 rounded-xl text-sm text-white hover:border-white/20 transition-colors text-left ${className ?? ''}`}
        >
          <CalendarDays className="w-4 h-4 text-white/40 shrink-0" />
          <span className="flex-1">{label}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3 bg-surface-card border-white/10" align="start">
        {/* Year nav */}
        <div className="flex items-center justify-between mb-3">
          <button type="button" onClick={() => setViewYear(viewYear - 1)} className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="text-sm font-semibold text-white">{viewYear}</span>
          <button type="button" onClick={() => setViewYear(viewYear + 1)} className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Month grid */}
        <div className="grid grid-cols-3 gap-1.5">
          {MONTHS.map((name, i) => {
            const isSelected = viewYear === selectedYear && i === selectedMonth;
            return (
              <button
                key={i}
                type="button"
                onClick={() => handleSelect(i)}
                className={`py-2 rounded-lg text-xs font-medium transition-colors ${
                  isSelected
                    ? 'bg-picoty-red text-white'
                    : 'text-white/60 hover:bg-white/10 hover:text-white'
                }`}
              >
                {name}
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
