import { Outlet, Link, useLocation, useOutletContext } from 'react-router-dom';
import { NotificationBell } from '../components/NotificationBell';
import { useOnline } from '../hooks/useOnline';
import { usePendingReviewCount } from '../hooks/usePendingReviewCount';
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
  MapPin,
  Users,
  FolderOpen,
  BadgeCheck,
  Clock,
  BarChart3,
  Menu,
  ChevronsUpDown,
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
}

export function AppLayout({ userName, userRole, userSites, onLogout }: AppLayoutProps) {
  const location = useLocation();
  const isAdmin = userRole === 'icpe_admin' || userRole === 'super_admin';
  const online = useOnline();
  const pendingReviewCount = usePendingReviewCount();

  const navItems: NavItem[] = [
    { to: '/', label: 'Accueil', show: true, icon: Home },
    { to: '/tests', label: 'Mes tests', show: !isAdmin, icon: ClipboardCheck },
    { to: '/calendar', label: 'Calendrier', show: true, icon: Calendar },
    { to: '/sites', label: 'Sites', show: isAdmin, icon: MapPin },
    { to: '/admin/users', label: 'Utilisateurs', show: isAdmin, icon: Users },
    { to: '/documents', label: 'Classeur ICPE', show: true, icon: FolderOpen },
    { to: '/reviews', label: 'Validations', show: isAdmin, icon: BadgeCheck, badge: pendingReviewCount },
    { to: '/history', label: 'Historique', show: true, icon: Clock },
    { to: '/conformity', label: 'Analyses', show: isAdmin, icon: BarChart3 },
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
            {visibleItems.map((item) => {
              const Icon = item.icon;
              return (
                <Tooltip key={item.to}>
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
                    {item.label}
                    {item.badge != null && item.badge > 0 && ` (${item.badge})`}
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </nav>

          {/* User avatar at bottom */}
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={onLogout}
                className="mt-4"
              >
                <Avatar>
                  <AvatarFallback className="bg-picoty-red/20 text-picoty-red font-bold text-sm">
                    {userName.charAt(0)}
                  </AvatarFallback>
                </Avatar>
              </button>
            </TooltipTrigger>
            <TooltipContent side="right" sideOffset={8}>
              {userName} — {ROLE_LABELS[userRole] ?? userRole}
            </TooltipContent>
          </Tooltip>
        </aside>

        {/* Main content area */}
        <div className="flex-1 flex flex-col min-w-0">
          {!online && (
            <div className="bg-status-pending text-white text-center py-2 text-sm font-medium">
              Vous etes hors connexion
            </div>
          )}

          {/* Mobile top bar */}
          <header className="sm:hidden bg-surface-card px-4 py-3 flex items-center justify-between sticky top-0 z-50">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="text-white/60">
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
                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.to}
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
                      );
                    })}
                  </nav>
                </ScrollArea>

                <Separator />

                {/* User / logout at bottom */}
                <div className="px-3 py-4">
                  <button
                    onClick={onLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-muted-foreground hover:bg-white/5 hover:text-destructive transition-colors"
                  >
                    <Avatar size="sm">
                      <AvatarFallback className="bg-picoty-red/20 text-picoty-red font-bold text-xs">
                        {userName.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1 text-left">
                      <p className="font-medium text-foreground truncate text-sm">{userName}</p>
                      <p className="text-xs text-muted-foreground truncate">{ROLE_LABELS[userRole] ?? userRole}</p>
                    </div>
                    <ChevronsUpDown className="w-4 h-4 opacity-40 shrink-0" />
                  </button>
                </div>
              </SheetContent>
            </Sheet>

            <Link to="/">
              <img src={logoSrc} alt="Picoty" className="h-6" />
            </Link>
            <NotificationBell />
          </header>

          {/* Desktop top bar */}
          <header className="hidden sm:flex px-6 py-4 items-center justify-between sticky top-0 z-40">
            <h2 className="text-lg font-semibold text-foreground">
              {visibleItems.find((i) => isActive(i.to))?.label ?? 'Accueil'}
            </h2>
            <div className="flex items-center gap-3">
              <NotificationBell />
            </div>
          </header>

          <main className="flex-1 p-4 sm:p-6 w-full">
            <Outlet context={{ userRole, userSites, isAdmin } satisfies AppContext} />
          </main>
        </div>
      </div>
    </TooltipProvider>
  );
}
