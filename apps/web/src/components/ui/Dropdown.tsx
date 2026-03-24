import { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DropdownOption {
  value: string;
  label: string;
  icon?: React.ReactNode;
  dot?: string;
}

interface DropdownProps {
  options: DropdownOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon?: React.ReactNode;
}

export function Dropdown({ options, value, onChange, placeholder, icon }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const displayLabel = selected?.label ?? placeholder ?? '';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'w-full flex items-center gap-2.5 bg-secondary border rounded-xl py-2.5 text-sm transition-all cursor-pointer text-left pr-10 relative',
            icon || selected?.dot ? 'pl-3.5' : 'pl-4',
            open
              ? 'border-picoty-red/50 ring-2 ring-picoty-red/30'
              : 'border-border hover:border-muted-foreground/30',
          )}
        >
          {icon && <span className="shrink-0 text-muted-foreground">{icon}</span>}
          {selected?.dot && <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', selected.dot)} />}
          {selected?.icon && <span className="shrink-0">{selected.icon}</span>}
          <span className={cn('truncate', selected ? 'text-foreground' : 'text-muted-foreground')}>
            {displayLabel}
          </span>
          <ChevronDown className={cn(
            'absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground transition-transform',
            open && 'rotate-180',
          )} />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[var(--radix-popover-trigger-width)] p-0 rounded-[16px] bg-card border-border"
      >
        <ScrollArea className="max-h-64">
          <div className="py-1.5">
            {options.map((opt) => {
              const isActive = opt.value === value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => { onChange(opt.value); setOpen(false); }}
                  className={cn(
                    'w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm text-left transition-colors',
                    isActive
                      ? 'bg-picoty-red/10 text-picoty-red font-medium'
                      : 'text-foreground hover:bg-white/5',
                  )}
                >
                  {opt.dot && <span className={cn('w-2.5 h-2.5 rounded-full shrink-0', opt.dot)} />}
                  {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                  <span className="truncate">{opt.label}</span>
                  {isActive && <Check className="w-4 h-4 ml-auto shrink-0 text-picoty-red" />}
                </button>
              );
            })}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
