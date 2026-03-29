import { useState } from 'react';
import { MapPin, Check, ChevronsUpDown } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from '@/components/ui/command';
import { cn } from '@/lib/utils';

export interface SiteOption {
  id: string;
  name: string;
  region?: string | null;
}

interface SiteComboboxProps {
  sites: SiteOption[];
  value: string;
  onChange: (siteId: string) => void;
  placeholder?: string;
  allOption?: boolean; // Show "Tous les sites" option
}

export function SiteCombobox({ sites, value, onChange, placeholder = 'Sélectionner un site', allOption = false }: SiteComboboxProps) {
  const [open, setOpen] = useState(false);

  const selected = sites.find((s) => s.id === value);
  const displayLabel = selected?.name ?? (allOption && !value ? 'Tous les sites' : placeholder);

  // Group by region
  const regions = new Map<string, SiteOption[]>();
  for (const site of sites) {
    const region = site.region ?? 'Autre';
    if (!regions.has(region)) regions.set(region, []);
    regions.get(region)!.push(site);
  }

  const hasMultipleRegions = regions.size > 1;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'w-full flex items-center gap-2.5 bg-secondary border rounded-xl py-2.5 text-sm transition-all cursor-pointer text-left pr-10 pl-3.5 relative',
            open
              ? 'border-picoty-red/50 ring-2 ring-picoty-red/30'
              : 'border-border hover:border-muted-foreground/30',
          )}
        >
          <MapPin className="w-4 h-4 shrink-0 text-muted-foreground" />
          <span className={cn('truncate', selected || (allOption && !value) ? 'text-foreground' : 'text-muted-foreground')}>
            {displayLabel}
          </span>
          <ChevronsUpDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        </button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[var(--radix-popover-trigger-width)] p-0 rounded-[16px] bg-card border-border"
      >
        <Command>
          <CommandInput placeholder="Rechercher un site..." />
          <CommandList>
            <CommandEmpty>Aucun site trouvé</CommandEmpty>

            {allOption && (
              <CommandGroup>
                <CommandItem
                  value="__all__"
                  onSelect={() => { onChange(''); setOpen(false); }}
                  className={cn(!value && 'text-picoty-red')}
                >
                  <span>Tous les sites</span>
                  {!value && <Check className="ml-auto w-4 h-4 text-picoty-red" />}
                </CommandItem>
              </CommandGroup>
            )}

            {hasMultipleRegions ? (
              Array.from(regions.entries())
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([region, regionSites]) => (
                  <CommandGroup key={region} heading={region}>
                    {regionSites.map((site) => (
                      <CommandItem
                        key={site.id}
                        value={`${site.name} ${site.region ?? ''}`}
                        onSelect={() => { onChange(site.id); setOpen(false); }}
                        className={cn(site.id === value && 'text-picoty-red')}
                      >
                        <span className="truncate">{site.name}</span>
                        {site.id === value && <Check className="ml-auto w-4 h-4 text-picoty-red" />}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ))
            ) : (
              <CommandGroup>
                {sites.map((site) => (
                  <CommandItem
                    key={site.id}
                    value={`${site.name} ${site.region ?? ''}`}
                    onSelect={() => { onChange(site.id); setOpen(false); }}
                    className={cn(site.id === value && 'text-picoty-red')}
                  >
                    <span className="truncate">{site.name}</span>
                    {site.region && <span className="ml-auto text-xs text-muted-foreground">{site.region}</span>}
                    {site.id === value && <Check className="ml-auto w-4 h-4 text-picoty-red" />}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
