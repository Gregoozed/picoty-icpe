import { useState } from 'react';
import type { Matcher } from 'react-day-picker';
import { format, parse } from 'date-fns';
import { fr } from 'date-fns/locale';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface DatePickerProps {
  value: string; // yyyy-MM-dd or ''
  onChange: (value: string) => void;
  placeholder?: string;
  minDate?: string; // yyyy-MM-dd
  maxDate?: string; // yyyy-MM-dd
  className?: string;
}

export function DatePicker({ value, onChange, placeholder = 'Choisir une date', minDate, maxDate, className }: DatePickerProps) {
  const [open, setOpen] = useState(false);

  const selected = value ? parse(value, 'yyyy-MM-dd', new Date()) : undefined;
  const disabled: Matcher[] = [];
  if (minDate) disabled.push({ before: parse(minDate, 'yyyy-MM-dd', new Date()) });
  if (maxDate) disabled.push({ after: parse(maxDate, 'yyyy-MM-dd', new Date()) });

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex items-center gap-2 w-full px-3 py-2 rounded-lg border border-white/10 bg-surface-card text-sm text-left transition-colors hover:border-white/20 focus:outline-none focus:ring-1 focus:ring-picoty-red/30',
            !value && 'text-white/40',
            value && 'text-white',
            className,
          )}
        >
          <CalendarIcon className="w-4 h-4 text-white/40 shrink-0" />
          {selected ? format(selected, 'd MMM yyyy', { locale: fr }) : placeholder}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 bg-surface-card border-white/10" align="start" sideOffset={4}>
        <Calendar
          mode="single"
          selected={selected}
          onSelect={(date) => {
            onChange(date ? format(date, 'yyyy-MM-dd') : '');
            setOpen(false);
          }}
          disabled={disabled.length > 0 ? disabled : undefined}
          defaultMonth={selected}
        />
      </PopoverContent>
    </Popover>
  );
}
