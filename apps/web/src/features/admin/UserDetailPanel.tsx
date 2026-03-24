import { useState, useEffect } from 'react';
import { X, MapPin, Loader2 } from 'lucide-react';
import { GroupBadge } from '../../components/ui/GroupBadge';
import { api } from '../../lib/api';
import { ROLE_LABELS } from '../../types/constants';

interface GroupOption {
  id: string;
  slug: string;
  label: string;
}

interface UserDetailPanelProps {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    lastLogin: string | null;
    groups: GroupOption[];
    sites: { id: string; name: string }[];
  };
  onClose: () => void;
  onGroupsUpdated: () => void;
}

export function UserDetailPanel({ user, onClose, onGroupsUpdated }: UserDetailPanelProps) {
  const [allGroups, setAllGroups] = useState<GroupOption[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<Set<string>>(
    new Set(user.groups.map((g) => g.id)),
  );
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    api.get('/users/groups').then(({ data }) => setAllGroups(data.groups)).catch(() => {});
  }, []);

  useEffect(() => {
    setSelectedGroupIds(new Set(user.groups.map((g) => g.id)));
    setDirty(false);
  }, [user.id]);

  const toggleGroup = (groupId: string) => {
    setSelectedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/users/${user.id}/groups`, { groupIds: Array.from(selectedGroupIds) });
      setDirty(false);
      onGroupsUpdated();
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />

      {/* Panel */}
      <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-surface-card z-50 shadow-xl ring-1 ring-white/10 flex flex-col animate-slide-in">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#2a2a2a] flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Detail utilisateur</h2>
          <button type="button" onClick={onClose} className="p-2 text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {/* User info */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Informations</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-picoty-red/10 flex items-center justify-center">
                <span className="text-picoty-red font-bold text-lg">{user.name.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <p className="font-medium text-white">{user.name}</p>
                <p className="text-sm text-gray-400">{user.email}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-gray-400">Role</p>
                <p className="font-medium text-white">{ROLE_LABELS[user.role] ?? user.role}</p>
              </div>
              <div>
                <p className="text-gray-400">Statut</p>
                <p className={`font-medium ${user.isActive ? 'text-emerald-600' : 'text-gray-400'}`}>
                  {user.isActive ? 'Actif' : 'Inactif'}
                </p>
              </div>
              {user.lastLogin && (
                <div className="col-span-2">
                  <p className="text-gray-400">Derniere connexion</p>
                  <p className="font-medium text-white">
                    {new Date(user.lastLogin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Groups */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Groupes</h3>
            {allGroups.length === 0 ? (
              <div className="flex items-center justify-center py-4">
                <Loader2 className="animate-spin w-5 h-5 text-picoty-red" />
              </div>
            ) : (
              <div className="space-y-1.5">
                {allGroups.map((group) => {
                  const checked = selectedGroupIds.has(group.id);
                  return (
                    <label
                      key={group.id}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                        checked ? 'bg-picoty-red/5' : 'hover:bg-white/5'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleGroup(group.id)}
                        className="w-4 h-4 rounded border-[#2a2a2a] text-picoty-red focus:ring-picoty-red/30"
                      />
                      <GroupBadge slug={group.slug} label={group.label} />
                    </label>
                  );
                })}
              </div>
            )}
          </section>

          {/* Sites */}
          {user.sites.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                Sites ({user.sites.length})
              </h3>
              <div className="space-y-1">
                {user.sites.map((site) => (
                  <div key={site.id} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-surface-elevated">
                    <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                    <span className="text-sm text-white">{site.name}</span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Save bar */}
        {dirty && (
          <div className="px-5 py-4 border-t border-[#2a2a2a] bg-surface-card">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-picoty-red text-white font-medium text-sm hover:bg-picoty-red/90 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Enregistrement...' : 'Enregistrer les groupes'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
