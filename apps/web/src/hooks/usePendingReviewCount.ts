import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

export function usePendingReviewCount() {
  const { data } = useQuery({
    queryKey: ['pending-review-count'],
    queryFn: () => api.get('/tests/pending-review-count').then(r => r.data),
    refetchInterval: 60_000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  });
  return data?.count ?? 0;
}
