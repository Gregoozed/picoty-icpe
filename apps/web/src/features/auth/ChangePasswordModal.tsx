import { useState, useEffect, useRef } from 'react';
import { X, Eye, EyeOff, Lock } from 'lucide-react';
import { api } from '../../lib/api';

interface ChangePasswordModalProps {
  onClose: () => void;
}

export function ChangePasswordModal({ onClose }: ChangePasswordModalProps) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const focusable = el.querySelectorAll<HTMLElement>('input, button, [tabindex]:not([tabindex="-1"])');
    focusable[0]?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { onClose(); return; }
      if (e.key !== 'Tab' || focusable.length === 0) return;
      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const isValid = currentPassword.length > 0 && newPassword.length >= 8 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    setSaving(true);
    setError(null);
    try {
      await api.post('/auth/change-password', { currentPassword, newPassword });
      setSuccess(true);
      setTimeout(onClose, 1500);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        .response?.data?.error?.message ?? 'Erreur lors du changement de mot de passe';
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50" onClick={onClose}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="change-password-title" className="bg-surface-card rounded-2xl shadow-xl ring-1 ring-white/10 w-full max-w-sm" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-picoty-red" />
              <h2 id="change-password-title" className="text-lg font-semibold text-white">Changer le mot de passe</h2>
            </div>
            <button type="button" onClick={onClose} className="p-1.5 text-gray-400 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>

          {success ? (
            <div className="px-5 py-8 text-center">
              <div className="w-12 h-12 rounded-full bg-status-ok/10 flex items-center justify-center mx-auto mb-3">
                <Lock className="w-6 h-6 text-status-ok" />
              </div>
              <p className="text-white font-semibold">Mot de passe modifié</p>
              <p className="text-sm text-white/50 mt-1">Votre mot de passe a été mis à jour.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="px-5 py-4 space-y-4">
              {error && (
                <div role="alert" className="bg-status-nok/10 text-status-nok text-sm px-3 py-2 rounded-lg">
                  {error}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-sm text-white/60">Mot de passe actuel</label>
                <div className="relative">
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    className="w-full px-3 py-2.5 pr-10 bg-surface-elevated border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                  />
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                    {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-sm text-white/60">Nouveau mot de passe</label>
                <div className="relative">
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2.5 pr-10 bg-surface-elevated border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                  />
                  <button type="button" onClick={() => setShowNew(!showNew)} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white">
                    {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {newPassword.length > 0 && newPassword.length < 8 && (
                  <p className="text-xs text-status-pending">Minimum 8 caracteres</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-sm text-white/60">Confirmer le nouveau mot de passe</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2.5 bg-surface-elevated border border-white/10 rounded-lg text-sm text-white focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
                />
                {confirmPassword.length > 0 && newPassword !== confirmPassword && (
                  <p className="text-xs text-status-nok">Les mots de passe ne correspondent pas</p>
                )}
              </div>

              <button
                type="submit"
                disabled={!isValid || saving}
                className="w-full py-2.5 rounded-xl bg-picoty-red text-white font-medium text-sm hover:bg-picoty-red/90 disabled:opacity-50 transition-colors"
              >
                {saving ? 'Modification...' : 'Modifier le mot de passe'}
              </button>
            </form>
          )}
      </div>
    </div>
  );
}
