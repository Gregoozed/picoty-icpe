import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../hooks/useNotifications';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Bell, BellOff, Loader2 } from 'lucide-react';

function getNotificationRoute(type: string, relatedId: string): string {
  switch (type) {
    case 'test_due_soon':
    case 'test_overdue':
    case 'test_replay_requested':
    case 'test_reminder_manual':
      return `/tests?open=${relatedId}`;
    case 'vp_expiring_soon':
    case 'vp_expired':
      return '/documents';
    default:
      return `/history?testId=${relatedId}`;
  }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes}min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days}j`;
}

export function NotificationBell() {
  const navigate = useNavigate();
  const { unreadCount, notifications, loading, fetchNotifications, markAsRead, markAllAsRead } = useNotifications();
  const [open, setOpen] = useState(false);

  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen) fetchNotifications();
    setOpen(isOpen);
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative text-white/60 hover:text-white" aria-label="Notifications">
          <Bell className="w-5 h-5" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 bg-picoty-red text-white text-[10px] font-bold rounded-full min-w-[18px] h-[18px] flex items-center justify-center px-1">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-80 sm:w-96 p-0 rounded-[20px] bg-card border-border"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-foreground">Notifications</h3>
            {unreadCount > 0 && (
              <span className="bg-picoty-red text-white text-[10px] font-bold rounded-full min-w-[20px] h-5 flex items-center justify-center px-1.5">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllAsRead}
              className="text-xs font-medium text-picoty-red hover:text-picoty-red-dark transition-colors"
            >
              Tout marquer comme lu
            </button>
          )}
        </div>

        {/* List */}
        <ScrollArea className="max-h-[60vh]">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-picoty-red" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-10 px-4">
              <BellOff className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">Aucune notification</p>
            </div>
          ) : (
            notifications.map((n, i) => (
              <div key={n.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (!n.isRead) markAsRead(n.id);
                    if (n.relatedId) {
                      setOpen(false);
                      navigate(getNotificationRoute(n.type, n.relatedId));
                    }
                  }}
                  className={`w-full text-left px-4 py-3.5 transition-colors hover:bg-white/5 ${
                    n.isRead ? '' : 'bg-picoty-red/5'
                  } ${n.relatedId ? 'cursor-pointer' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`w-2 h-2 rounded-full shrink-0 mt-1.5 transition-colors ${
                      n.isRead ? 'bg-transparent' : 'bg-picoty-red'
                    }`} />
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm leading-snug ${n.isRead ? 'text-muted-foreground' : 'text-foreground font-medium'}`}>
                        {n.subject}
                      </p>
                      <p className="text-xs text-muted-foreground/70 mt-1">
                        {timeAgo(n.createdAt)}
                      </p>
                    </div>
                  </div>
                </button>
                {i < notifications.length - 1 && <Separator />}
              </div>
            ))
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
}
