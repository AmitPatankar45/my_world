import { useMemo, useState } from 'react';
import { ArrowUpRight, Feather, Plus, Sparkles, X } from 'lucide-react';
import { PlaceCollection, TripMemory } from '../types/memory';
import { getAllTripMoodsMap } from '../utils/journalExtras';
import { ResolvedImage } from './ResolvedMedia';
import { TripCard3D } from './TripCard3D';

interface MemoriesGalleryProps {
  trips: TripMemory[];
  places: PlaceCollection[];
  onSelectTrip: (trip: TripMemory) => void;
  onAddMemory: () => void;
}

export function MemoriesGallery({
  trips,
  places,
  onSelectTrip,
  onAddMemory,
}: MemoriesGalleryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [dismissFlashback, setDismissFlashback] = useState(false);

  const placeNameBySlug = useMemo(() => {
    const map = new Map<string, string>();
    for (const place of places) {
      map.set(place.slug, place.name.toLowerCase());
    }
    return map;
  }, [places]);

  const moodsByTrip = useMemo(() => getAllTripMoodsMap(), [trips]);

  const sortedTrips = useMemo(() => {
    const seen = new Set<string>();
    const unique = trips.filter((t) => {
      if (seen.has(t.id)) return false;
      seen.add(t.id);
      return true;
    });

    const query = searchQuery.trim().toLowerCase();
    const filtered = !query
      ? unique
      : unique.filter((t) => {
        const placeLabel = placeNameBySlug.get(t.placeSlug) ?? '';
        const tripMoods = (moodsByTrip[t.id] || []).join(' ').toLowerCase();
        return (
          t.destinationName.toLowerCase().includes(query) ||
          t.tripName.toLowerCase().includes(query) ||
          t.locationName.toLowerCase().includes(query) ||
          t.shortMemory.toLowerCase().includes(query) ||
          t.description.toLowerCase().includes(query) ||
          t.dateDisplay.toLowerCase().includes(query) ||
          t.visitDate.toLowerCase().includes(query) ||
          placeLabel.includes(query) ||
          tripMoods.includes(query) ||
          t.memories.some(
            (m) =>
              m.title.toLowerCase().includes(query) ||
              m.story.toLowerCase().includes(query) ||
              (m.specialMoment || '').toLowerCase().includes(query)
          )
        );
      });

    return [...filtered].sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [trips, searchQuery, placeNameBySlug, moodsByTrip]);

  const hasSearch = searchQuery.trim().length > 0;
  const currentMonth = new Date().getMonth() + 1;
  const currentMonthLabel = new Date().toLocaleDateString('en-US', { month: 'long' });

  const flashbackTrip = useMemo(() => {
    if (hasSearch || dismissFlashback) return null;
    const sameMonth = sortedTrips.filter((t) => {
      const monthPart = Number(t.visitDate.split('-')[1]);
      return monthPart === currentMonth;
    });
    return sameMonth[0] || null;
  }, [sortedTrips, hasSearch, dismissFlashback, currentMonth]);

  return (
    <section className="relative z-10 mx-auto max-w-7xl px-5 sm:px-10 lg:px-14 pt-24 sm:pt-32 pb-32 sm:pb-36">
      {/* Editorial Header & Minimal Search */}
      <div className="animate-fade-up flex flex-col md:flex-row md:items-end justify-between gap-6 sm:gap-8 border-b border-parchment/10 pb-8 sm:pb-10">
        <div className="space-y-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amberGlow">
            My Travel Memories
          </p>

          <p className="max-w-xl text-sm sm:text-base font-light leading-relaxed text-sand/85">
            Every trip kept like a quiet chapter—photographs, moving light, and the words I
            never wanted to forget.
          </p>
        </div>
      </div>

      {/* Nostalgic Seasonal Highlight */}
      {flashbackTrip && (
        <div className="animate-fade-up mt-8 sm:mt-10 glass-surface relative overflow-hidden rounded-[26px] p-4 sm:p-6">
          <button
            type="button"
            onClick={() => setDismissFlashback(true)}
            aria-label="Dismiss memory highlight"
            className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-full border border-parchment/10 bg-obsidian/60 text-sand/70 hover:text-parchment"
          >
            <X className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onSelectTrip(flashbackTrip)}
            className="group flex w-full flex-col sm:flex-row sm:items-center gap-5 text-left"
          >
            <div className="h-28 w-full sm:h-24 sm:w-36 shrink-0 overflow-hidden rounded-2xl border border-parchment/10">
              <ResolvedImage
                src={flashbackTrip.coverImage}
                alt={flashbackTrip.destinationName}
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <div className="flex-1 pr-8 space-y-1.5">
              <div className="inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-amberGlow">
                <Sparkles className="h-3 w-3" />
                <span>{currentMonthLabel} in Your Journey · {flashbackTrip.dateDisplay}</span>
              </div>
              <h3 className="font-serif text-2xl sm:text-3xl font-light text-parchment group-hover:text-goldSoft transition-colors">
                {flashbackTrip.destinationName}
              </h3>
              <p className="line-clamp-1 text-xs sm:text-sm font-light text-sand/85">
                {flashbackTrip.shortMemory}
              </p>
            </div>
            <span className="hidden sm:inline-flex items-center gap-2 pr-8 text-[11px] uppercase tracking-[0.2em] text-amberGlow">
              Revisit
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {sortedTrips.length === 0 ? (
        <div className="animate-fade-up mt-12 sm:mt-16 glass-surface rounded-[28px] p-10 sm:p-16 text-center">
          <Feather className="mx-auto h-9 w-9 text-amberGlow/80" />
          <h3 className="mt-5 font-serif text-3xl font-light text-parchment">
            {hasSearch
              ? 'No memories matched that search.'
              : 'This chapter is waiting for its first story.'}
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm font-light text-sand/80">
            {hasSearch
              ? 'Try searching for another destination, fort, waterfall, mood, or date.'
              : 'Add photographs, videos, or an older memory from years past to keep this place alive.'}
          </p>
          {hasSearch ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-amberGlow/50 bg-amberGlow/15 px-7 py-3 text-xs uppercase tracking-[0.2em] text-parchment transition-all hover:bg-amberGlow/25"
            >
              Clear Search
            </button>
          ) : (
            <button
              type="button"
              onClick={onAddMemory}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-amberGlow/50 bg-amberGlow/15 px-7 py-3 text-xs uppercase tracking-[0.2em] text-parchment transition-all hover:bg-amberGlow/25"
            >
              <Plus className="h-4 w-4 text-amberGlow" />
              Add Memory
            </button>
          )}
        </div>
      ) : (
        <div className="mt-10 sm:mt-12 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {sortedTrips.map((trip, index) => (
            <TripCard3D
              key={trip.id}
              trip={trip}
              index={index}
              featured={index === 0 && !hasSearch}
              onSelect={onSelectTrip}
            />
          ))}
        </div>
      )}
    </section>
  );
}
