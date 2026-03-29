import { useState, useEffect, useRef } from 'react';
import { X, MapPin, Building2 } from 'lucide-react';
import { api } from '../../lib/api';
import { ROLE_LABELS } from '../../types/constants';

interface EntityOption {
  id: string;
  name: string;
  slug: string;
}

interface UserDetailPanelProps {
  user: {
    id: string;
    email: string;
    name: string;
    role: string;
    isActive: boolean;
    lastLogin: string | null;
    entityId: string | null;
    entity: EntityOption | null;
    sites: { id: string; name: string }[];
  };
  entities: EntityOption[];
  onClose: () => void;
  onUpdated: () => void;
}

export function UserDetailPanel({ user, entities, onClose, onUpdated }: UserDetailPanelProps) {
  const [selectedEntityId, setSelectedEntityId] = useState<string | null>(user.entityId);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedEntityId(user.entityId);
    setDirty(false);
  }, [user.id]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    panelRef.current?.focus();
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const handleEntityChange = (entityId: string) => {
    setSelectedEntityId(entityId || null);
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      await api.put(`/users/${user.id}/entity`, { entityId: selectedEntityId });
      setDirty(false);
      onUpdated();
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        .response?.data?.error?.message ?? 'Erreur lors de la sauvegarde';
      setSaveError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/40 z-50" onClick={onClose} />

      {/* Panel */}
      <div ref={panelRef} role="dialog" aria-modal="true" aria-label="Détail utilisateur" tabIndex={-1} className="fixed inset-y-0 right-0 w-full sm:w-96 bg-surface-card z-50 shadow-xl ring-1 ring-white/10 flex flex-col animate-slide-in">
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
                  <p className="text-gray-400">Dernière connexion</p>
                  <p className="font-medium text-white">
                    {new Date(user.lastLogin).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Entity */}
          <section className="space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-2">
              <Building2 className="w-3.5 h-3.5" />
              Entité
            </h3>
            <select
              value={selectedEntityId ?? ''}
              onChange={(e) => handleEntityChange(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg bg-surface-elevated border border-white/10 text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
            >
              <option value="">Aucune entite</option>
              {entities.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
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
          <div className="px-5 py-4 border-t border-[#2a2a2a] bg-surface-card space-y-2">
            {saveError && (
              <div className="bg-status-nok/10 text-status-nok text-sm px-3 py-2 rounded-lg">{saveError}</div>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-picoty-red text-white font-medium text-sm hover:bg-picoty-red/90 disabled:opacity-50 transition-colors"
            >
              {saving ? 'Enregistrement...' : "Enregistrer l'entite"}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
