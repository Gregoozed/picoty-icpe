import { useState } from 'react';
import { Button } from '../../components/ui/Button';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<boolean>;
  error: string | null;
  loading: boolean;
}

export function LoginPage({ onLogin, error, loading }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onLogin(email, password);
  };

  return (
    <div className="min-h-svh flex items-center justify-center bg-picoty-gray-50 px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-picoty-red rounded-2xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white font-bold text-2xl">P</span>
          </div>
          <h1 className="text-2xl font-bold text-picoty-gray-900">ICPE Picoty</h1>
          <p className="text-picoty-gray-700 mt-1">Plateforme de tests reglementaires</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-picoty-gray-100 p-6 space-y-4">
          {error && (
            <div className="bg-status-nok-light text-status-nok text-sm p-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-picoty-gray-700 mb-1">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-picoty-gray-100 focus:outline-none focus:ring-2 focus:ring-picoty-red/50 focus:border-picoty-red text-base"
              placeholder="votre@email.fr"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-picoty-gray-700 mb-1">
              Mot de passe
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2.5 rounded-lg border border-picoty-gray-100 focus:outline-none focus:ring-2 focus:ring-picoty-red/50 focus:border-picoty-red text-base"
              placeholder="Votre mot de passe"
            />
          </div>

          <Button type="submit" size="lg" loading={loading} className="w-full">
            Se connecter
          </Button>
        </form>
      </div>
    </div>
  );
}
