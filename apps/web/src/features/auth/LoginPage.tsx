import { useState, useEffect } from 'react';
import { api } from '../../lib/api';
import type { DemoAccount } from '../../hooks/useAuth';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import logoSrc from '../../assets/logo-picoty-white.svg';
import { ROLE_LABELS } from '../../types/constants';

const ROLE_COLORS: Record<string, string> = {
  super_admin: 'bg-picoty-red text-white border-transparent',
  icpe_admin: 'bg-picoty-red/80 text-white border-transparent',
  station_manager: 'bg-status-ok text-white border-transparent',
};

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<boolean>;
  onDemoLogin: (email: string) => Promise<boolean>;
  error: string | null;
  loading: boolean;
}

export function LoginPage({ onLogin, onDemoLogin, error, loading }: LoginPageProps) {
  const [accounts, setAccounts] = useState<DemoAccount[]>([]);
  const [demoAvailable, setDemoAvailable] = useState<boolean | null>(null);
  const [loadingAccounts, setLoadingAccounts] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    api.get('/auth/demo-accounts')
      .then(({ data }) => {
        setAccounts(data.accounts);
        setDemoAvailable(true);
      })
      .catch(() => {
        setDemoAvailable(false);
      })
      .finally(() => setLoadingAccounts(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    await onLogin(email, password);
  };

  const admins = accounts.filter((a) => a.role !== 'station_manager');
  const managers = accounts.filter((a) => a.role === 'station_manager');

  return (
    <div className="min-h-svh flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <img src={logoSrc} alt="Picoty" className="h-12 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-foreground">Plateforme ICPE</h1>
          <p className="text-muted-foreground mt-1">
            {demoAvailable ? 'Selectionnez un profil' : 'Connectez-vous'}
          </p>
        </div>

        {error && (
          <div className="bg-destructive/10 text-destructive text-sm p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        {loadingAccounts ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-8 h-8 animate-spin text-picoty-red" />
          </div>
        ) : demoAvailable ? (
          <div className="space-y-3">
            {/* Admins */}
            {admins.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Administration</p>
                <div className="space-y-2">
                  {admins.map((account) => (
                    <AccountButton key={account.id} account={account} onClick={() => onDemoLogin(account.email)} disabled={loading} />
                  ))}
                </div>
              </div>
            )}

            {/* Managers */}
            {managers.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2 mt-4">Chefs de station</p>
                <div className="space-y-2">
                  {managers.map((account) => (
                    <AccountButton key={account.id} account={account} onClick={() => onDemoLogin(account.email)} disabled={loading} />
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* Standard login form */
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-foreground mb-1.5">Email</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.fr"
                required
                className="w-full px-3 py-2.5 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-foreground mb-1.5">Mot de passe</label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full px-3 py-2.5 bg-surface-card border border-white/10 rounded-xl text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-picoty-red text-white rounded-xl text-sm font-semibold hover:bg-picoty-red-dark transition-colors disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Se connecter'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

function AccountButton({ account, onClick, disabled }: { account: DemoAccount; onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="w-full bg-card rounded-[16px] border border-border p-4 flex items-center gap-4 transition-all hover:border-picoty-red/30 active:scale-[0.98] disabled:opacity-50 text-left"
    >
      <Avatar size="lg">
        <AvatarFallback className="bg-picoty-red/10 text-picoty-red font-bold text-lg">
          {account.name.charAt(0)}
        </AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-foreground">{account.name}</p>
        <p className="text-xs text-muted-foreground truncate">{account.email}</p>
      </div>
      <Badge variant="outline" className={cn('text-[10px] font-bold shrink-0', ROLE_COLORS[account.role] ?? 'bg-muted text-muted-foreground')}>
        {ROLE_LABELS[account.role] ?? account.role}
      </Badge>
    </button>
  );
}
