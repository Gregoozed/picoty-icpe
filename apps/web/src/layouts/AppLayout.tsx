import { useState, useEffect, useRef, useCallback } from 'react';
import { Outlet, Link, useLocation, useOutletContext } from 'react-router-dom';
import { NotificationBell } from '../components/NotificationBell';
import { CommandPalette } from '../components/CommandPalette';
import { ChangePasswordModal } from '../features/auth/ChangePasswordModal';
import { useOnline } from '../hooks/useOnline';

import type { UserSite } from '../hooks/useAuth';
import { ROLE_LABELS } from '../types/constants';
import logoSrc from '../assets/logo-picoty-white.svg';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Home,
  ClipboardCheck,
  Calendar,
  ListChecks,
  MapPin,
  Users,
  FolderOpen,
  Clock,
  BarChart3,
  Menu,
  Lock,
  LogOut,
  Wrench,
  FileCog,
  Shield,
  Search,
  Fuel,
  Package,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

export interface AppContext {
  userRole: string;
  userSites: UserSite[];
  isAdmin: boolean;
}

export function useAppContext() {
  return useOutletContext<AppContext>();
}

interface AppLayoutProps {
  userName: string;
  userRole: string;
  userSites: UserSite[];
  onLogout: () => void;
}


interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  show: boolean;
  badge?: number;
  group?: string;
}

export function AppLayout({ userName, userRole, userSites, onLogout }: AppLayoutProps) {
  const location = useLocation();
  const isAdmin = userRole === 'icpe_admin' || userRole === 'super_admin';
  const online = useOnline();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const lastScrollY = useRef(0);
  const headerHiddenRef = useRef(false);

  // Cmd+K / Ctrl+K keyboard shortcut
  const handleKeyDown = useCallback((e: KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
      e.preventDefault();
      setShowSearch(true);
    }
  }, []);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      const next = y > 48 && y > lastScrollY.current;
      lastScrollY.current = y;
      if (next !== headerHiddenRef.current) {
        headerHiddenRef.current = next;
        setHeaderHidden(next);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navItems: NavItem[] = [
    { to: '/', label: 'Accueil', show: true, icon: Home },
    { to: '/tests', label: 'Mes tests', show: !isAdmin, icon: ClipboardCheck },
    { to: '/calendar', label: 'Calendrier', show: true, icon: Calendar },
    { to: '/pending-tests', label: 'Tests', show: isAdmin, icon: ListChecks },
    { to: '/sites', label: 'Sites', show: isAdmin, icon: MapPin },
    { to: '/documents', label: 'Classeur ICPE', show: true, icon: FolderOpen },
    { to: '/history', label: 'Historique', show: true, icon: Clock },
    { to: '/conformity', label: 'Analyses', show: isAdmin, icon: BarChart3 },
    { to: '/admin/users', label: 'Utilisateurs', show: isAdmin, icon: Users },
    // ── Paramètres Tests (admin only) ──
    { to: '/admin/tests', label: 'Paramètres Tests', show: isAdmin, icon: FileCog },
    { to: '/admin/supplies', label: 'Demandes appro', show: isAdmin, icon: Package },
    { to: '/admin/audit', label: 'Journal d\'audit', show: isAdmin, icon: Shield },
  ];

  const visibleItems = navItems.filter((item) => item.show);

  const isActive = (to: string) => {
    if (to === '/') return location.pathname === '/';
    return location.pathname.startsWith(to);
  };

  return (
    <TooltipProvider>
      <div className="min-h-svh flex">
        {/* Desktop sidebar — icon only */}
        <aside className="hidden sm:flex w-16 flex-col items-center py-4 shrink-0 sticky top-0 h-svh">
          {/* Logo mark */}
          <Link to="/" className="mb-6">
            <div className="w-10 h-10 rounded-full bg-picoty-red flex items-center justify-center">
              <span className="text-white font-black text-sm">P</span>
            </div>
          </Link>

          {/* Nav icons with Tooltips */}
          <nav className="flex-1 flex flex-col items-center gap-1.5 overflow-y-auto">
            {visibleItems.map((item, idx) => {
              const Icon = item.icon;
              const prevGroup = idx > 0 ? visibleItems[idx - 1].group : undefined;
              const showSeparator = item.group && item.group !== prevGroup;
              return (
                <div key={item.to} className="flex flex-col items-center w-full">
                  {showSeparator && (
                    <div className="w-8 h-px bg-white/10 my-1.5" />
                  )}
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link
                        to={item.to}
                        className={`relative w-11 h-11 flex items-center justify-center rounded-full transition-colors ${
                          isActive(item.to)
                            ? 'bg-white text-surface-base'
                            : 'text-[#555] hover:text-white'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        {item.badge != null && item.badge > 0 && (
                          <span className="absolute top-0 right-0 min-w-[14px] h-[14px] flex items-center justify-center rounded-full bg-picoty-red text-white text-[8px] font-bold px-0.5 ring-1 ring-surface-base">
                            {item.badge > 99 ? '99+' : item.badge}
                          </span>
                        )}
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right" sideOffset={8}>
                      {item.group && showSeparator ? `${item.group} — ` : ''}{item.label}
                      {item.badge != null && item.badge > 0 && ` (${item.badge})`}
                    </TooltipContent>
                  </Tooltip>
                </div>
              );
            })}
          </nav>

          {/* Supply request */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/supplies"
                className={`w-11 h-11 flex items-center justify-center rounded-full transition-colors ${
                  location.pathname === '/supplies'
                    ? 'text-blue-300 bg-blue-400/10'
                    : 'text-blue-400 hover:text-blue-300'
                }`}
              >
                <Fuel className="w-5 h-5" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              Demande d&apos;approvisionnement
            </TooltipContent>
          </Tooltip>

          {/* Intervention request */}
          <Tooltip>
            <TooltipTrigger asChild>
              <Link
                to="/interventions/new"
                className={`w-11 h-11 flex items-center justify-center rounded-full transition-colors ${
                  location.pathname === '/interventions/new'
                    ? 'text-amber-300 bg-amber-400/10'
                    : 'text-amber-400 hover:text-amber-300'
                }`}
              >
                <Wrench className="w-5 h-5" />
              </Link>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              Demande d&apos;intervention
            </TooltipContent>
          </Tooltip>

          {/* User avatar at bottom with dropdown */}
          <div className="relative mt-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <button onClick={() => setShowUserMenu(!showUserMenu)} aria-label="Menu utilisateur">
                  <Avatar>
                    <AvatarFallback className="bg-picoty-red/20 text-picoty-red font-bold text-sm">
                      {userName.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                </button>
              </TooltipTrigger>
              {!showUserMenu && (
                <TooltipContent side="right" sideOffset={8}>
                  {userName} — {ROLE_LABELS[userRole] ?? userRole}
                </TooltipContent>
              )}
            </Tooltip>
            {showUserMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowUserMenu(false)} />
                <div className="absolute left-full bottom-0 ml-2 z-50 w-52 bg-surface-card rounded-xl shadow-xl ring-1 ring-white/10 py-1.5 text-sm">
                  <div className="px-3 py-2 border-b border-white/10">
                    <p className="font-medium text-white truncate">{userName}</p>
                    <p className="text-xs text-white/40">{ROLE_LABELS[userRole] ?? userRole}</p>
                  </div>
                  <button
                    onClick={() => { setShowUserMenu(false); setShowPasswordModal(true); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-left text-white/70 hover:bg-white/5 hover:text-white transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    Changer le mot de passe
                  </button>
                  <button
                    onClick={() => { setShowUserMenu(false); onLogout(); }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-status-nok/70 hover:bg-status-nok/5 hover:text-status-nok transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Déconnexion
                  </button>
                </div>
              </>
            )}
          </div>
        </aside>

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0">
          {!online && (
            <div className="bg-status-pending text-white text-center py-2 text-sm font-medium">
              Vous êtes hors connexion
            </div>
          )}

          {/* Mobile top bar */}
          <header className={`sm:hidden bg-surface-card px-4 py-3 flex items-center justify-between sticky top-0 z-50 transition-transform duration-300 ${headerHidden ? '-translate-y-full' : 'translate-y-0'}`}>
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="text-white/60" aria-label="Menu de navigation">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-64 bg-card p-0" showCloseButton={false}>
                {/* Drawer header */}
                <SheetHeader className="px-5 py-5 border-b border-border">
                  <SheetTitle className="flex items-center justify-between">
                    <Link to="/">
                      <img src={logoSrc} alt="Picoty" className="h-8" />
                    </Link>
                  </SheetTitle>
                </SheetHeader>

                {/* Station manager: show their single site */}
                {!isAdmin && userSites.length === 1 && (
                  <div className="px-5 py-3 border-b border-border">
                    <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider mb-1">Ma station</p>
                    <p className="text-sm font-medium text-foreground">{userSites[0].name}</p>
                  </div>
                )}

                {/* Nav links */}
                <ScrollArea className="flex-1">
                  <nav className="px-3 py-4 space-y-1">
                    {visibleItems.map((item, idx) => {
                      const Icon = item.icon;
                      const prevGroup = idx > 0 ? visibleItems[idx - 1].group : undefined;
                      const showSeparator = item.group && item.group !== prevGroup;
                      return (
                        <div key={item.to}>
                          {showSeparator && (
                            <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider px-3 pt-4 pb-1">{item.group}</p>
                          )}
                          <Link
                            to={item.to}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                              isActive(item.to)
                                ? 'bg-white text-surface-base'
                                : 'text-muted-foreground hover:bg-white/5 hover:text-foreground'
                            }`}
                          >
                            <Icon className="w-5 h-5" />
                            <span className="flex-1">{item.label}</span>
                            {item.badge != null && item.badge > 0 && (
                              <span className="min-w-[20px] h-5 flex items-center justify-center rounded-full bg-picoty-red text-white text-[11px] font-bold px-1.5">
                                {item.badge > 99 ? '99+' : item.badge}
                              </span>
                            )}
                          </Link>
                        </div>
                      );
                    })}
                  </nav>
                </ScrollArea>

                {/* Supply & Intervention requests */}
                <div className="px-3 py-1 space-y-0.5">
                  <Link
                    to="/supplies"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-blue-400 hover:bg-blue-500/10 transition-colors"
                  >
                    <Fuel className="w-5 h-5" />
                    Demande d&apos;approvisionnement
                  </Link>
                  <Link
                    to="/interventions/new"
                    className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-400 hover:bg-amber-500/10 transition-colors"
                  >
                    <Wrench className="w-5 h-5" />
                    Demande d&apos;intervention
                  </Link>
                </div>

                <Separator />

                {/* User section at bottom */}
                <div className="px-3 py-4 space-y-1">
                  <div className="flex items-center gap-3 px-3 py-2.5">
                    <Avatar size="sm">
                      <AvatarFallback className="bg-picoty-red/20 text-picoty-red font-bold text-xs">
                        {userName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="font-medium text-foreground truncate text-sm">{userName}</p>
                      <p className="text-xs text-muted-foreground truncate">{ROLE_LABELS[userRole] ?? userRole}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-left text-muted-foreground hover:bg-white/5 transition-colors"
                  >
                    <Lock className="w-4 h-4" />
                    Changer le mot de passe
                  </button>
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:bg-white/5 hover:text-destructive transition-colors"
                  >
                    <LogOut className="w-4 h-4" />
                    Déconnexion
                  </button>
                </div>
              </SheetContent>
            </Sheet>

            <Link to="/">
              <img src={logoSrc} alt="Picoty" className="h-6" />
            </Link>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowSearch(true)}
                className="w-9 h-9 flex items-center justify-center rounded-full text-white/40"
                aria-label="Rechercher"
              >
                <Search className="w-5 h-5" />
              </button>
              <NotificationBell />
            </div>
          </header>

          {/* Desktop top bar */}
          <header className={`hidden sm:flex px-6 py-4 items-center justify-between sticky top-0 z-40 transition-transform duration-300 ${headerHidden ? '-translate-y-full' : 'translate-y-0'}`}>
            <h2 className="text-lg font-semibold text-foreground">
              {visibleItems.find((i) => isActive(i.to))?.label ?? 'Accueil'}
            </h2>
            <div className="flex items-center gap-3">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setShowSearch(true)}
                    className="w-9 h-9 flex items-center justify-center rounded-full text-white/40 hover:text-white hover:bg-white/5 transition-colors"
                    aria-label="Rechercher (Ctrl+K)"
                  >
                    <Search className="w-4.5 h-4.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Rechercher (⌘K)</TooltipContent>
              </Tooltip>
              <NotificationBell />
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 w-full">
            <Outlet context={{ userRole, userSites, isAdmin } satisfies AppContext} />
          </main>
        </div>
      </div>

      {showPasswordModal && (
        <ChangePasswordModal onClose={() => setShowPasswordModal(false)} />
      )}

      <CommandPalette isAdmin={isAdmin} open={showSearch} onOpenChange={setShowSearch} />
    </TooltipProvider>
  );
}
