import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
} from '@/components/ui/command';
import { Home, ClipboardCheck, Calendar, MapPin, FolderOpen, Clock, BarChart3, Users, FileCog, Wrench, Shield, Search, User } from 'lucide-react';
import { useSearch } from '../hooks/useSearch';
import { FrequencyBadge } from './ui/FrequencyBadge';
import { ROLE_LABELS } from '../types/constants';

interface CommandPaletteProps {
  isAdmin: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PAGES = [
  { label: 'Accueil', to: '/', icon: Home, admin: false },
  { label: 'Mes tests', to: '/tests', icon: ClipboardCheck, admin: false },
  { label: 'Calendrier', to: '/calendar', icon: Calendar, admin: false },
  { label: 'Classeur ICPE', to: '/documents', icon: FolderOpen, admin: false },
  { label: 'Historique', to: '/history', icon: Clock, admin: false },
  { label: 'Tests', to: '/pending-tests', icon: ClipboardCheck, admin: true },
  { label: 'Sites', to: '/sites', icon: MapPin, admin: true },
  { label: 'Analyses', to: '/conformity', icon: BarChart3, admin: true },
  { label: 'Utilisateurs', to: '/admin/users', icon: Users, admin: true },
  { label: 'Paramètres Tests', to: '/admin/tests', icon: FileCog, admin: true },
  { label: 'Journal d\'audit', to: '/admin/audit', icon: Shield, admin: true },
  { label: 'Demande d\'intervention', to: '/interventions/new', icon: Wrench, admin: false },
];

export function CommandPalette({ isAdmin, open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const { data: searchResults } = useSearch(query);

  const visiblePages = PAGES.filter((p) => !p.admin || isAdmin);

  const select = useCallback(
    (to: string) => {
      onOpenChange(false);
      setQuery('');
      navigate(to);
    },
    [navigate, onOpenChange],
  );

  // Reset query when closing
  useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const sites = searchResults?.sites ?? [];
  const testDefs = searchResults?.testDefinitions ?? [];
  const users = searchResults?.users ?? [];

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Recherche"
      description="Rechercher un site, un test, une page..."
      showCloseButton={false}
    >
      <CommandInput
        placeholder="Rechercher..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        <CommandEmpty>Aucun résultat</CommandEmpty>

        {/* Static pages */}
        <CommandGroup heading="Pages">
          {visiblePages.map((page) => {
            const Icon = page.icon;
            return (
              <CommandItem key={page.to} onSelect={() => select(page.to)}>
                <Icon className="w-4 h-4 text-white/40" />
                <span>{page.label}</span>
              </CommandItem>
            );
          })}
        </CommandGroup>

        {/* Dynamic: Sites */}
        {sites.length > 0 && (
          <CommandGroup heading="Sites">
            {sites.map((site) => (
              <CommandItem
                key={`site-${site.id}`}
                onSelect={() => select(isAdmin ? `/sites/${site.id}` : `/documents/${site.id}`)}
              >
                <MapPin className="w-4 h-4 text-picoty-red" />
                <div className="flex-1 min-w-0">
                  <span className="block text-sm truncate">{site.name}</span>
                  {site.address && <span className="block text-xs text-white/40 truncate">{site.address}</span>}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Dynamic: Test Definitions */}
        {testDefs.length > 0 && (
          <CommandGroup heading="Tests">
            {testDefs.map((td) => (
              <CommandItem
                key={`td-${td.id}`}
                onSelect={() => select(isAdmin ? '/admin/tests' : '/tests')}
              >
                <Search className="w-4 h-4 text-white/40" />
                <span className="flex-1 truncate">{td.name}</span>
                <FrequencyBadge frequency={td.frequency} />
              </CommandItem>
            ))}
          </CommandGroup>
        )}

        {/* Dynamic: Users (admin only) */}
        {users.length > 0 && (
          <CommandGroup heading="Utilisateurs">
            {users.map((u) => (
              <CommandItem
                key={`user-${u.id}`}
                onSelect={() => select('/admin/users')}
              >
                <User className="w-4 h-4 text-white/40" />
                <div className="flex-1 min-w-0">
                  <span className="block text-sm truncate">{u.name}</span>
                  <span className="block text-xs text-white/40 truncate">{u.email}</span>
                </div>
                <span className="text-xs text-white/30">{ROLE_LABELS[u.role] ?? u.role}</span>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </CommandDialog>
  );
}
