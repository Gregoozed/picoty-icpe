import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import type { DemoAccount } from '../../hooks/useAuth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Loader2,
  Fuel,
  Shield,
  ChevronRight,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import logoWhite from '../../assets/logo-picoty-white.png';

import stationBg from '../../assets/station-bg.jpg';
import { ROLE_LABELS } from '../../types/constants';

const ROLE_COLORS: Record<string, string> = {
  super_admin: 'bg-picoty-red text-white border-transparent',
  icpe_admin: 'bg-picoty-red/80 text-white border-transparent',
  station_manager: 'bg-status-ok text-white border-transparent',
};

const ROLE_ICONS: Record<string, string> = {
  super_admin: '👑',
  icpe_admin: '🛡️',
  station_manager: '⛽',
};

type View = 'choice' | 'classic' | 'demo';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<boolean>;
  onDemoLogin: (email: string) => Promise<boolean>;
  error: string | null;
  loading: boolean;
}

export function LoginPage({ onLogin, onDemoLogin, error, loading }: LoginPageProps) {
  const [view, setView] = useState<View>('choice');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [loadingAccounts, setLoadingAccounts] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setMounted(true));
  }, []);

  const handleSso = () => {
    // TODO: redirect to SSO provider (e.g. /api/v1/auth/sso/redirect)
    window.location.href = '/api/v1/auth/sso/redirect';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    // Admin backdoor → demo accounts
    if (email.toLowerCase() === 'admin' && password === 'Admin') {
      setLoadingAccounts(true);
      try {
        const { data } = await api.get('/auth/demo-accounts');
        setAccounts(data.accounts);
        setView('demo');
      } catch {
        await onLogin(email, password);
      } finally {
        setLoadingAccounts(false);
      }
      return;
    }

    await onLogin(email, password);
  };

  const handleBack = () => {
    setView('choice');
    setEmail('');
    setPassword('');
  };

  const admins = accounts.filter((a) => a.role !== 'station_manager');
  const managers = accounts.filter((a) => a.role === 'station_manager');

  return (
    <div className="min-h-svh relative overflow-hidden bg-surface-base">
      {/* Background photo */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${stationBg})` }}
      />
      {/* Dark overlay — gradient from solid dark at center/bottom to slightly transparent at top */}
      <div className="absolute inset-0 bg-gradient-to-t from-surface-base via-surface-base/90 to-surface-base/75" />
      {/* Extra vignette for depth */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(26,29,35,0.6)_100%)]" />

      {/* Main content */}
      <div className="relative z-10 min-h-svh flex flex-col items-center justify-center px-4 py-12">
        {/* Logo + branding */}
        <div
          className={cn(
            'text-center mb-10 transition-all duration-700',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-4',
          )}
        >
          <div className="flex items-center justify-center mb-6">
            <img src={logoWhite} alt="Picoty" className="h-30" />
          </div>
          <div className="flex items-center justify-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-picoty-red/15 flex items-center justify-center">
              <Shield className="w-4 h-4 text-picoty-red" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">
              Plateforme ICPE
            </h1>
          </div>
          <p className="text-sm text-white/40 max-w-xs mx-auto">
            Gestion des contrôles réglementaires et de la conformité des installations classées
          </p>
        </div>

        {/* Card */}
        <div
          className={cn(
            'w-full max-w-[400px] transition-all duration-700 delay-150',
            mounted ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6',
          )}
        >
          {/* ─── Choice view ─── */}
          {view === 'choice' && (
            <div className="bg-surface-card/80 backdrop-blur-sm border border-white/[0.06] rounded-2xl p-6 shadow-2xl shadow-black/20">
              <h2 className="text-lg font-semibold text-white mb-1">Connexion</h2>
              <p className="text-sm text-white/40 mb-6">Choisissez votre méthode de connexion</p>

              {error && (
                <div className="bg-status-nok/10 border border-status-nok/20 text-status-nok text-sm p-3 rounded-xl mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-status-nok shrink-0" />
                  {error}
                </div>
              )}

              <div className="space-y-3">
                {/* SSO Button */}
                <button
                  type="button"
                  onClick={handleSso}
                  className="w-full py-3 bg-white text-surface-base rounded-xl text-sm font-semibold hover:bg-white/90 active:scale-[0.98] transition-all flex items-center justify-center gap-2.5"
                >
                  <KeyRound className="w-4.5 h-4.5" />
                  Se connecter avec le SSO
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3 py-1">
                  <div className="flex-1 h-px bg-white/[0.08]" />
                  <span className="text-[11px] font-medium text-white/25 uppercase tracking-wider">ou</span>
                  <div className="flex-1 h-px bg-white/[0.08]" />
                </div>

                {/* Classic login button */}
                <button
                  type="button"
                  onClick={() => setView('classic')}
                  className="w-full py-3 bg-white/[0.05] border border-white/[0.08] text-white rounded-xl text-sm font-medium hover:bg-white/[0.08] hover:border-white/[0.12] active:scale-[0.98] transition-all flex items-center justify-center gap-2.5"
                >
                  <Mail className="w-4 h-4 text-white/60" />
                  Connexion avec identifiants
                </button>
              </div>
            </div>
          )}

          {/* ─── Classic login form ─── */}
          {view === 'classic' && (
            <div className="animate-[fadeSlideUp_0.25s_ease-out]">
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-1.5 text-sm text-white/40 hover:text-white transition-colors mb-3"
              >
                <ArrowLeft className="w-4 h-4" />
                Retour
              </button>

              <div className="bg-surface-card/80 backdrop-blur-sm border border-white/[0.06] rounded-2xl p-6 shadow-2xl shadow-black/20">
                <h2 className="text-lg font-semibold text-white mb-1">Connexion classique</h2>
                <p className="text-sm text-white/40 mb-6">Identifiez-vous avec votre email et mot de passe</p>

                {error && (
                  <div className="bg-status-nok/10 border border-status-nok/20 text-status-nok text-sm p-3 rounded-xl mb-4 flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-status-nok shrink-0" />
                    {error}
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label htmlFor="email" className="block text-xs font-medium text-white/50">
                      Identifiant
                    </label>
                    <input
                      id="email"
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="votre@email.fr"
                      autoComplete="username"
                      autoFocus
                      required
                      className="w-full px-3.5 py-2.5 bg-surface-base/60 border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="password" className="block text-xs font-medium text-white/50">
                      Mot de passe
                    </label>
                    <div className="relative">
                      <input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        autoComplete="current-password"
                        required
                        className="w-full px-3.5 py-2.5 pr-10 bg-surface-base/60 border border-white/[0.08] rounded-xl text-sm text-white placeholder:text-white/25 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/60 transition-colors"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || loadingAccounts}
                    className="w-full py-2.5 bg-picoty-red text-white rounded-xl text-sm font-semibold hover:bg-picoty-red-dark active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading || loadingAccounts ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Se connecter
                        <ChevronRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* ─── Demo account selector ─── */}
          {view === 'demo' && (
            <div className="animate-[fadeSlideUp_0.3s_ease-out]">
              <button
                type="button"
                onClick={handleBack}
                className="flex items-center gap-1.5 text-sm text-white/40 hover:text-white transition-colors mb-3"
              >
                <ArrowLeft className="w-4 h-4" />
                Retour
              </button>

              <div className="bg-surface-card/80 backdrop-blur-sm border border-white/[0.06] rounded-2xl p-5 shadow-2xl shadow-black/20">
                <h2 className="text-lg font-semibold text-white mb-1">Choisir un profil</h2>
                <p className="text-sm text-white/40 mb-5">Sélectionnez un compte pour la démonstration</p>

                {/* Admins */}
                {admins.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-2">
                      Administration
                    </p>
                    <div className="space-y-2">
                      {admins.map((account) => (
                        <AccountCard
                          key={account.id}
                          account={account}
                          onClick={() => onDemoLogin(account.email)}
                          disabled={loading}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Managers */}
                {managers.length > 0 && (
                  <div>
                    <p className="text-[10px] font-semibold text-white/30 uppercase tracking-wider mb-2">
                      Chefs de station
                    </p>
                    <div className="space-y-2">
                      {managers.map((account) => (
                        <AccountCard
                          key={account.id}
                          account={account}
                          onClick={() => onDemoLogin(account.email)}
                          disabled={loading}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div
          className={cn(
            'mt-10 text-center transition-all duration-700 delay-300',
            mounted ? 'opacity-100' : 'opacity-0',
          )}
        >
          <div className="flex items-center justify-center gap-4 text-[11px] text-white/20">
            <div className="flex items-center gap-1.5">
              <Fuel className="w-3.5 h-3.5" />
              <span>Gamac</span>
            </div>
            <span>·</span>
            <span>ICPE v1.0</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function AccountCard({
  account,
  onClick,
  disabled,
}: {
  account: DemoAccount;
  onClick: () => void;
  disabled: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full flex items-center gap-3 px-3.5 py-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-left transition-all hover:bg-white/[0.06] hover:border-picoty-red/30 active:scale-[0.98] disabled:opacity-50 group"
    >
      <Avatar>
        <AvatarFallback className="bg-picoty-red/15 text-picoty-red font-bold text-sm">
          {ROLE_ICONS[account.role] ?? account.name.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-white">{account.name}</p>
        <p className="text-[11px] text-white/30 truncate">{account.email}</p>
      </div>
      <Badge
        variant="outline"
        className={cn(
          'text-[10px] font-bold shrink-0',
          ROLE_COLORS[account.role] ?? 'bg-muted text-muted-foreground',
        )}
      >
        {ROLE_LABELS[account.role] ?? account.role}
      </Badge>
      <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/40 transition-colors shrink-0" />
    </button>
  );
}
