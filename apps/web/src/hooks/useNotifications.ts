import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';

interface NotificationItem {
  id: string;
  type: string;
  subject: string;
  body: string;
  isRead: boolean;
  relatedId: string | null;
  createdAt: string;
}

export function useNotifications() {
  const queryClient = useQueryClient();

  // Unread count — polls every 30s, pauses when tab hidden
  const { data: countData } = useQuery({
    queryKey: ['notifications-unread-count'],
    queryFn: () => api.get('/notifications/unread-count').then(r => r.data),
    refetchInterval: 30_000,
    refetchIntervalInBackground: false, // Pause when tab hidden
    refetchOnWindowFocus: true,
    staleTime: 15_000,
  });
  const unreadCount = countData?.count ?? 0;

  // Notifications list — fetched on demand (when bell is clicked)
  const { data: notifsData, isLoading: loading, refetch: fetchNotifications } = useQuery({
    queryKey: ['notifications-list'],
    queryFn: () => api.get('/notifications?limit=20').then(r => r.data),
    enabled: false, // Only fetch when explicitly called
    staleTime: 15_000,
  });
  const notifications: NotificationItem[] = notifsData?.notifications ?? [];

  const markAsRead = useCallback(async (id: string) => {
    await api.patch(`/notifications/${id}/read`);
    queryClient.setQueryData(['notifications-list'], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        notifications: old.notifications.map((n: NotificationItem) =>
          n.id === id ? { ...n, isRead: true } : n
        ),
      };
    });
    queryClient.setQueryData(['notifications-unread-count'], (old: any) => {
      if (!old) return old;
      return { ...old, count: Math.max(0, (old.count ?? 0) - 1) };
    });
  }, [queryClient]);

  const markAllAsRead = useCallback(async () => {
    await api.patch('/notifications/read-all');
    queryClient.setQueryData(['notifications-list'], (old: any) => {
      if (!old) return old;
      return {
        ...old,
        notifications: old.notifications.map((n: NotificationItem) => ({ ...n, isRead: true })),
      };
    });
    queryClient.setQueryData(['notifications-unread-count'], { count: 0 });
  }, [queryClient]);

  return {
    unreadCount,
    notifications,
    loading,
    fetchNotifications: () => { fetchNotifications(); },
    markAsRead,
    markAllAsRead,
  };
}
