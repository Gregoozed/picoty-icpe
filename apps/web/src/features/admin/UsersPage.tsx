import { useMemo, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, MapPin, Building2 } from 'lucide-react';
import { CardListSkeleton } from '../../components/ui/PageSkeletons';
import { Pagination } from '../../components/ui/Pagination';
import { UserDetailPanel } from './UserDetailPanel';
import { api } from '../../lib/api';
import { ROLE_STYLES, ENTITY_COLORS } from '../../types/constants';

const PAGE_SIZE = 20;

interface EntityItem {
  id: string;
  name: string;
  slug: string;
}

interface UserItem {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLogin: string | null;
  entityId: string | null;
  entity: EntityItem | null;
  sites: { id: string; name: string }[];
}

export function UsersPage() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [filterRole, setFilterRole] = useState<string>('');
  const [filterEntityId, setFilterEntityId] = useState<string>('');

  const { data: entitiesData } = useQuery({
    queryKey: ['entities'],
    queryFn: () => api.get('/users/entities').then(r => r.data),
    staleTime: 60_000,
  });
  const entities: EntityItem[] = entitiesData?.entities ?? [];

  const { data: usersData, isLoading: loading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => {
      const params = search ? `?search=${encodeURIComponent(search)}` : '';
      return api.get(`/users${params}`).then(r => r.data);
    },
    staleTime: 30_000,
  });
  const users: UserItem[] = usersData?.users ?? [];

  const [page, setPage] = useState(1);

  // Client-side filters
  let filtered = users;
  if (filterRole) filtered = filtered.filter((u) => u.role === filterRole);
  if (filterEntityId) filtered = filtered.filter((u) => u.entityId === filterEntityId);

  // Reset page when filters change
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = useMemo(
    () => filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
    [filtered, currentPage],
  );

  const selectedUser = users.find((u) => u.id === selectedUserId);

  // Count by role
  const countByRole = { super_admin: 0, icpe_admin: 0, station_manager: 0 };
  for (const u of users) {
    if (u.role in countByRole) countByRole[u.role as keyof typeof countByRole]++;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-white shrink-0">Utilisateurs</h1>
        <span className="text-sm text-white/40">{filtered.length} utilisateur{filtered.length > 1 ? 's' : ''}</span>
      </div>

      {/* Search + role chips */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Rechercher par nom ou email..."
            className="w-full pl-10 pr-4 py-2 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
          />
        </div>
        <div className="flex gap-1.5 shrink-0">
          <FilterChip active={!filterRole} onClick={() => { setFilterRole(''); setPage(1); }} label="Tous" />
          {countByRole.super_admin > 0 && (
            <FilterChip active={filterRole === 'super_admin'} onClick={() => { setFilterRole('super_admin'); setPage(1); }} label={`SA (${countByRole.super_admin})`} color="bg-picoty-red" />
          )}
          {countByRole.icpe_admin > 0 && (
            <FilterChip active={filterRole === 'icpe_admin'} onClick={() => { setFilterRole('icpe_admin'); setPage(1); }} label={`Admin (${countByRole.icpe_admin})`} color="bg-blue-500" />
          )}
          {countByRole.station_manager > 0 && (
            <FilterChip active={filterRole === 'station_manager'} onClick={() => { setFilterRole('station_manager'); setPage(1); }} label={`Chef (${countByRole.station_manager})`} color="bg-emerald-500" />
          )}
        </div>
      </div>

      {/* Entity filter chips */}
      {entities.length > 0 && (
        <div className="flex items-center gap-2">
          <Building2 className="w-3.5 h-3.5 text-white/30 shrink-0" />
          <div className="flex gap-1.5 flex-wrap">
            <FilterChip active={!filterEntityId} onClick={() => { setFilterEntityId(''); setPage(1); }} label="Toutes entites" />
            {entities.map((e) => (
              <FilterChip
                key={e.id}
                active={filterEntityId === e.id}
                onClick={() => { setFilterEntityId(filterEntityId === e.id ? '' : e.id); setPage(1); }}
                label={e.name}
              />
            ))}
          </div>
        </div>
      )}

      {/* User list */}
      {loading ? (
        <CardListSkeleton count={8} />
      ) : filtered.length === 0 ? (
        <p className="text-sm text-white/60 text-center py-8">Aucun utilisateur trouve</p>
      ) : (
        <div className="space-y-1">
          {paginated.map((user) => {
            const role = ROLE_STYLES[user.role] ?? { label: user.role, bg: 'bg-white/10', text: 'text-white/60' };
            const entityColor = user.entity ? (ENTITY_COLORS[user.entity.slug] ?? 'bg-white/10 text-white/60') : '';
            return (
              <button
                key={user.id}
                type="button"
                onClick={() => setSelectedUserId(user.id)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg bg-surface-card border border-white/5 text-left hover:ring-1 hover:ring-picoty-red/30 transition-all"
              >
                <div className="w-8 h-8 rounded-full bg-picoty-red/10 flex items-center justify-center shrink-0">
                  <span className="text-picoty-red font-bold text-xs">{user.name.charAt(0).toUpperCase()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-white truncate">{user.name}</p>
                </div>
                <span className="text-xs text-white/40 truncate hidden sm:block max-w-[180px]">{user.email}</span>
                {user.entity && (
                  <span className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium ${entityColor}`}>
                    {user.entity.name}
                  </span>
                )}
                <span className={`shrink-0 inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-medium ${role.bg} ${role.text}`}>
                  {role.label}
                </span>
                {user.sites.length > 0 && (
                  <span className="shrink-0 inline-flex items-center gap-1 text-[11px] text-white/40">
                    <MapPin className="w-3 h-3" />
                    {user.sites.length}
                  </span>
                )}
                {!user.isActive && (
                  <span className="shrink-0 w-2 h-2 rounded-full bg-white/20" title="Inactif" />
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      <Pagination page={currentPage} total={totalPages} onChange={setPage} />

      {/* Detail panel */}
      {selectedUser && (
        <UserDetailPanel
          user={selectedUser}
          entities={entities}
          onClose={() => setSelectedUserId(null)}
          onUpdated={() => queryClient.invalidateQueries({ queryKey: ['users'] })}
        />
      )}
    </div>
  );
}

function FilterChip({ active, onClick, label, color }: { active: boolean; onClick: () => void; label: string; color?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 px-2.5 py-1.5 rounded-full text-[11px] font-medium transition-colors ${
        active
          ? `${color ?? 'bg-picoty-red'} text-white`
          : 'bg-white/10 text-gray-300 hover:ring-1 hover:ring-picoty-red/30'
      }`}
    >
      {label}
    </button>
  );
}
