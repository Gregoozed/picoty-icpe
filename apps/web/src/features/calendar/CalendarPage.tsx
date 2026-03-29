import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { CalendarGrid } from './CalendarGrid';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { FrequencyBadge } from '../../components/ui/FrequencyBadge';
import { SiteCombobox } from '../../components/ui/SiteCombobox';
import { api } from '../../lib/api';
import { useAppContext } from '../../layouts/AppLayout';
import type { DayTest } from '../../types/calendar';

export function CalendarPage() {
  const { isAdmin } = useAppContext();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [filterSiteId, setFilterSiteId] = useState('');

  // Sites for filter (admin only)
  const { data: sitesData } = useQuery({
    queryKey: ['sites'],
    queryFn: () => api.get('/sites').then(r => r.data),
    enabled: isAdmin,
    staleTime: 10 * 60_000,
  });
  const filterSites: Array<{ id: string; name: string }> = sitesData?.sites ?? [];

  const monthStr = `${year}-${String(month + 1).padStart(2, '0')}`;
  const { data: calendarData, isLoading: loading } = useQuery({
    queryKey: ['calendar', monthStr],
    queryFn: () => api.get(`/tests/calendar?month=${monthStr}`).then(r => r.data),
    staleTime: 60_000,
  });
  const days: Record<string, DayTest[]> = calendarData?.days ?? {};

  // Filter by site if selected
  const filteredDays: Record<string, DayTest[]> = filterSiteId
    ? Object.fromEntries(
        Object.entries(days).map(([date, tests]) => [
          date,
          tests.filter(t => {
            const matchSite = filterSites.find((s) => s.id === filterSiteId);
            return matchSite ? t.siteName === matchSite.name : true;
          }),
        ]).filter(([, tests]) => (tests as DayTest[]).length > 0)
      )
    : days;

  const goToPrev = () => {
    if (month === 0) { setMonth(11); setYear(year - 1); }
    else setMonth(month - 1);
    setSelectedDay(null);
  };

  const goToNext = () => {
    if (month === 11) { setMonth(0); setYear(year + 1); }
    else setMonth(month + 1);
    setSelectedDay(null);
  };

  const monthLabel = new Date(year, month).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  // All events for the month, sorted by date
  const allEvents = Object.entries(filteredDays)
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([date, tests]) => tests.map((t) => ({ ...t, date })));

  // Events for selected day or all
  const sideEvents = selectedDay
    ? (filteredDays[selectedDay] ?? []).map((t) => ({ ...t, date: selectedDay }))
    : allEvents;

  const selectedDateLabel = selectedDay
    ? new Date(selectedDay + 'T00:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })
    : null;

  return (
    <div className="space-y-2 sm:space-y-4">
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-8 h-8 border-4 border-picoty-red border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row gap-2 sm:gap-4">
          {/* Calendar grid — left */}
          <div className="lg:w-[55%] shrink-0 space-y-2 sm:space-y-4">
            {/* Month navigation */}
            <div className="flex items-center justify-between bg-surface-card rounded-2xl sm:rounded-[20px] px-3 sm:px-4 py-2 sm:py-3 border border-white/5">
              <button
                type="button"
                onClick={goToPrev}
                aria-label="Mois précédent"
                className="p-1.5 sm:p-2 min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/5 transition-colors"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
              </button>
              <span className="font-semibold text-sm sm:text-base text-white capitalize">{monthLabel}</span>
              <button
                type="button"
                onClick={goToNext}
                aria-label="Mois suivant"
                className="p-1.5 sm:p-2 min-w-[36px] min-h-[36px] sm:min-w-[44px] sm:min-h-[44px] flex items-center justify-center rounded-lg hover:bg-white/5 transition-colors"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 text-gray-400" />
              </button>
            </div>

            {isAdmin && filterSites.length > 1 && (
              <SiteCombobox
                sites={filterSites}
                value={filterSiteId}
                onChange={setFilterSiteId}
                allOption
              />
            )}

            <div className="bg-surface-card rounded-2xl sm:rounded-[20px] p-2 sm:p-4 border border-white/5">
              <CalendarGrid
                year={year}
                month={month}
                days={filteredDays}
                selectedDay={selectedDay}
                onSelectDay={(day) => setSelectedDay(selectedDay === day ? null : day)}
              />
            </div>
          </div>

          {/* Event side panel — desktop only */}
          <div className="hidden lg:flex bg-surface-card rounded-[20px] border border-white/5 flex-1 flex-col min-h-0 max-h-[520px]">
            <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between shrink-0">
              <div>
                {selectedDay ? (
                  <>
                    <h3 className="font-semibold text-white capitalize">{selectedDateLabel}</h3>
                    <p className="text-xs text-white/60">{sideEvents.length} test{sideEvents.length > 1 ? 's' : ''}</p>
                  </>
                ) : (
                  <>
                    <h3 className="font-semibold text-white">Tests du mois</h3>
                    <p className="text-xs text-white/60">{allEvents.length} test{allEvents.length > 1 ? 's' : ''}</p>
                  </>
                )}
              </div>
              {selectedDay && (
                <button type="button" onClick={() => setSelectedDay(null)} className="text-xs text-picoty-red font-medium hover:underline">
                  Voir tout
                </button>
              )}
            </div>

            <div className="overflow-y-auto flex-1 p-3 space-y-2">
              {sideEvents.length === 0 ? (
                <p className="text-sm text-white/60 text-center py-8">Aucun test{selectedDay ? ' ce jour' : ' ce mois'}</p>
              ) : (
                sideEvents.map((t) => (
                  <EventCard key={`${t.id}-${t.date}`} event={t} showDate={!selectedDay} showSite={isAdmin} />
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile bottom sheet */}
      {selectedDay && (
        <div className="lg:hidden fixed inset-x-0 bottom-0 z-50">
          <div className="fixed inset-0 bg-black/30" onClick={() => setSelectedDay(null)} />
          <div className="relative bg-surface-card rounded-t-[20px] max-h-[50vh] flex flex-col">
            <div className="px-4 py-3 border-b border-[#2a2a2a]">
              <div className="w-8 h-1 bg-white/20 rounded-full mx-auto mb-2" />
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold text-white capitalize">{selectedDateLabel}</h3>
                  <p className="text-xs text-white/60">{(filteredDays[selectedDay] ?? []).length} test{(filteredDays[selectedDay] ?? []).length > 1 ? 's' : ''}</p>
                </div>
                <button type="button" onClick={() => setSelectedDay(null)} className="p-2 text-white/60" aria-label="Fermer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-3 space-y-2">
              {(filteredDays[selectedDay] ?? []).map((t) => (
                <EventCard key={t.id} event={{ ...t, date: selectedDay }} showDate={false} showSite={isAdmin} />
              ))}
              {(filteredDays[selectedDay] ?? []).length === 0 && (
                <p className="text-sm text-white/60 text-center py-4">Aucun test ce jour</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EventCard({ event, showDate, showSite = true }: { event: DayTest & { date: string }; showDate: boolean; showSite?: boolean }) {
  return (
    <div className="flex items-start gap-3 p-3 rounded-xl border border-white/10 hover:ring-1 hover:ring-picoty-red/30 transition-colors">
      {showDate && (
        <div className="w-10 h-10 rounded-lg bg-white/5 flex flex-col items-center justify-center shrink-0">
          <span className="text-xs font-bold text-white leading-none">
            {new Date(event.date + 'T00:00:00').getDate()}
          </span>
          <span className="text-[9px] text-white/60 uppercase">
            {new Date(event.date + 'T00:00:00').toLocaleDateString('fr-FR', { month: 'short' })}
          </span>
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-white truncate">{event.testName}</p>
          {event.frequency && <FrequencyBadge frequency={event.frequency} />}
        </div>
        {showSite && <p className="text-xs text-white/60 mt-0.5">{event.siteName}</p>}
      </div>
      <StatusBadge status={event.status} />
    </div>
  );
}
