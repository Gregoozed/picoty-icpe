import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';

interface SearchResults {
  sites: Array<{ id: string; name: string; address: string | null; region: string | null; entity?: { name: string } }>;
  testDefinitions: Array<{ id: string; name: string; frequency: string }>;
  users: Array<{ id: string; name: string; email: string; role: string }>;
}

export function useSearch(query: string) {
  return useQuery<SearchResults>({
    queryKey: ['search', query],
    queryFn: () => api.get(`/search?q=${encodeURIComponent(query)}`).then((r) => r.data),
    enabled: query.length >= 2,
    staleTime: 30_000,
  });
}
