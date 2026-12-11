import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Camera, ImagePlus, Plus, Volume2, VolumeX } from 'lucide-react';
import { MediaItem, PlaceCollection, TripMemory } from '../types/memory';
import { uploadMediaFile } from '../services/storageService';
import { getSoundscapeForContext, soundscapeEngine } from '../utils/soundscape';
import { ResolvedImage, ResolvedVideo } from './ResolvedMedia';

interface PlacesExperienceProps {
  places: PlaceCollection[];
  trips: TripMemory[];
  selectedPlaceSlug: string | null;
  userId?: string;
  onSelectPlace: (slug: string | null) => void;
  onSelectTrip: (trip: TripMemory) => void;
  onOpenLightbox: (items: MediaItem[], index: number, title?: string, location?: string) => void;
  onAddMemoryForPlace: (placeSlug: string) => void;
  onCreatePlace: (place: PlaceCollection) => Promise<void>;
}

export function PlacesExperience({
  places,
  trips,
  selectedPlaceSlug,
  userId,
  onSelectPlace,
  onSelectTrip,
  onOpenLightbox,
  onAddMemoryForPlace,
  onCreatePlace,
}: PlacesExperienceProps) {
  const [showNewPlaceForm, setShowNewPlaceForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newTagline, setNewTagline] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [newCover, setNewCover] = useState(
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1800&q=85'
  );
  const [creating, setCreating] = useState(false);
  const [ambientPlaying, setAmbientPlaying] = useState(false);

  useEffect(() => {
    setAmbientPlaying(false);
    soundscapeEngine.stop();
    return () => {
      soundscapeEngine.stop();
    };
  }, [selectedPlaceSlug]);

  const activePlace = useMemo(
    () => places.find((p) => p.slug === selectedPlaceSlug) || null,
    [places, selectedPlaceSlug]
  );

  const placeTrips = useMemo(() => {
    if (!activePlace) return [];
    const seen = new Set<string>();
    return trips
      .filter((t) => {
        if (t.placeSlug !== activePlace.slug || seen.has(t.id)) return false;
        seen.add(t.id);
        return true;
      })
      .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
  }, [trips, activePlace]);

  const placePhotos = useMemo(
    () =>
      placeTrips.flatMap((t) =>
        t.media
          .filter((m) => m.type === 'photo')
          .map((m) => ({ media: m, trip: t }))
      ),
    [placeTrips]
  );

  const placeVideos = useMemo(
    () =>
      placeTrips.flatMap((t) =>
        t.media
          .filter((m) => m.type === 'video')
          .map((m) => ({ media: m, trip: t }))
      ),
    [placeTrips]
  );

  const handleCreatePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      const slug = newName
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      await onCreatePlace({
        id: crypto.randomUUID(),
        slug: slug || `place-${Date.now()}`,
        name: newName.trim(),
        tagline: newTagline.trim() || 'A chapter kept close.',
        description:
          newDescription.trim() || 'Moments and photographs gathered from this corner of the world.',
        coverImage: newCover.trim(),
        createdAt: new Date().toISOString(),
      });
      setNewName('');
      setNewTagline('');
      setNewDescription('');
      setShowNewPlaceForm(false);
    } finally {
      setCreating(false);
    }
  };

  if (activePlace) {
    const allPhotos = placePhotos.map((p) => p.media);
    const soundscape = getSoundscapeForContext(activePlace.slug, activePlace.name);

    const toggleAmbient = () => {
      if (ambientPlaying) {
        soundscapeEngine.stop();
        setAmbientPlaying(false);
      } else {
        const started = soundscapeEngine.start(soundscape.mode);
        setAmbientPlaying(started);
      }
    };

    return (
      <section key={activePlace.slug} className="animate-fade-up relative z-10 pb-32 sm:pb-36">
        <div className="relative h-[56vh] min-h-[380px] sm:h-[68vh] sm:min-h-[460px] w-full overflow-hidden">
          <div className="h-full w-full transition-transform duration-[1400ms] ease-out scale-100">
            <ResolvedImage
              src={activePlace.coverImage}
              alt={activePlace.name}
              loading="eager"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/55 to-obsidian/35" />

          <div className="absolute inset-0 mx-auto flex max-w-7xl flex-col justify-between px-5 sm:px-10 lg:px-14 pt-24 sm:pt-28 pb-8 sm:pb-12">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => onSelectPlace(null)}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-full glass-pill px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-parchment transition-colors hover:text-amberGlow"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All Places
              </button>

              <button
                type="button"
                onClick={toggleAmbient}
                title={`Toggle ${soundscape.label} atmosphere`}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-full glass-pill px-4 py-2 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                  ambientPlaying
                    ? 'border-amberGlow/55 text-amberGlow'
                    : 'text-sand hover:text-parchment'
                }`}
              >
                {ambientPlaying ? (
                  <Volume2 className="h-3.5 w-3.5 text-amberGlow" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5" />
                )}
                <span>{soundscape.label}</span>
              </button>
            </div>

            <div className="max-w-3xl space-y-4">
              <p className="text-[11px] uppercase tracking-[0.28em] text-amberGlow">
                Destination Sanctuary
              </p>
              <h1 className="font-serif text-5xl sm:text-6xl lg:text-7xl font-light text-parchment">
                {activePlace.name}
              </h1>
              <p className="font-serif text-xl sm:text-2xl italic font-light text-goldSoft/90">
                {activePlace.tagline}
              </p>
              <p className="max-w-2xl text-sm sm:text-base font-light leading-relaxed text-sand/90">
                {activePlace.description}
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-7xl px-5 sm:px-10 lg:px-14 pt-10 sm:pt-16 space-y-14 sm:space-y-20">
          <div className="space-y-8">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-parchment/10 pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
                  Personal Notes & Journeys
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                  Stories Kept Here
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onAddMemoryForPlace(activePlace.slug)}
                className="inline-flex items-center gap-2 rounded-full border border-amberGlow/40 bg-amberGlow/10 px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-parchment transition-all hover:bg-amberGlow/20"
              >
                <Plus className="h-3.5 w-3.5 text-amberGlow" />
                Add Memory Here
              </button>
            </div>

            {placeTrips.length === 0 ? (
              <div className="glass-surface rounded-3xl p-12 text-center">
                <Camera className="mx-auto h-8 w-8 text-amberGlow/75" />
                <p className="mt-4 font-serif text-2xl font-light text-parchment">
                  No journeys recorded under {activePlace.name} yet.
                </p>
                <button
                  type="button"
                  onClick={() => onAddMemoryForPlace(activePlace.slug)}
                  className="mt-6 rounded-full border border-amberGlow/45 bg-amberGlow/15 px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-parchment hover:bg-amberGlow/25"
                >
                  Write the First Memory
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {placeTrips.map((trip) => (
                  <div
                    key={trip.id}
                    onClick={() => onSelectTrip(trip)}
                    className="group cursor-pointer glass-surface rounded-3xl p-6 sm:p-8 transition-all duration-500 hover:border-amberGlow/40"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.22em] text-amberGlow">
                          {trip.dateDisplay} · {trip.locationName}
                        </p>
                        <h3 className="mt-2 font-serif text-3xl font-light text-parchment group-hover:text-goldSoft transition-colors">
                          {trip.tripName}
                        </h3>
                      </div>
                      <ArrowUpRight className="h-5 w-5 shrink-0 text-sand/60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-amberGlow" />
                    </div>
                    <p className="mt-4 text-sm font-light leading-relaxed text-sand/85">
                      {trip.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {placePhotos.length > 0 && (
            <div className="space-y-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
                  Still Frames
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                  Masonry Gallery
                </h2>
              </div>

              <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
                {placePhotos.map(({ media, trip }, idx) => (
                  <figure
                    key={media.id}
                    onClick={() =>
                      onOpenLightbox(allPhotos, idx, activePlace.name, trip.destinationName)
                    }
                    className="group relative break-inside-avoid cursor-zoom-in overflow-hidden rounded-2xl border border-parchment/10 bg-midnight/60"
                  >
                    <ResolvedImage
                      src={media.url}
                      alt={media.caption || trip.destinationName}
                      className="w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                    />
                    <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-obsidian/95 via-obsidian/65 to-transparent p-4 sm:p-5 opacity-100 sm:opacity-0 transition-opacity duration-300 sm:group-hover:opacity-100">
                      <p className="text-xs font-light text-parchment">{media.caption}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-amberGlow">
                        {trip.destinationName} · {trip.dateDisplay}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </div>
          )}

          {placeVideos.length > 0 && (
            <div className="space-y-8">
              <div>
                <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
                  Moving Light
                </p>
                <h2 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                  Travel Films
                </h2>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                {placeVideos.map(({ media, trip }) => (
                  <div
                    key={media.id}
                    className="overflow-hidden rounded-3xl border border-parchment/10 bg-midnight/70 p-4"
                  >
                    <ResolvedVideo
                      src={media.url}
                      className="aspect-video w-full rounded-2xl object-cover bg-obsidian"
                    />
                    <div className="p-3">
                      <p className="text-sm font-light text-parchment">{media.caption}</p>
                      <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-amberGlow/85">
                        {trip.destinationName} · {trip.dateDisplay}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="relative z-10 mx-auto max-w-7xl px-5 sm:px-10 lg:px-14 pt-24 sm:pt-32 pb-32 sm:pb-36">
      <div className="animate-fade-up flex flex-col md:flex-row md:items-end justify-between gap-6 sm:gap-8 border-b border-parchment/10 pb-8 sm:pb-10">
        <div className="space-y-4">
          <p className="text-[11px] uppercase tracking-[0.28em] text-amberGlow">Places</p>
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-light text-parchment">
            Worlds Within Reach
          </h2>
          <p className="max-w-xl text-sm sm:text-base font-light leading-relaxed text-sand/85">
            Every landscape has its own atmosphere—high alpine ridges, midnight coasts, old stone
            cities, and hidden corners found off the beaten path.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowNewPlaceForm((prev) => !prev)}
          className="inline-flex items-center gap-2.5 self-start md:self-auto rounded-full border border-parchment/20 bg-midnight/60 px-6 py-3 text-xs uppercase tracking-[0.2em] text-parchment backdrop-blur-md transition-all hover:border-amberGlow/60"
        >
          <Plus className="h-4 w-4 text-amberGlow" />
          New Place
        </button>
      </div>

      {showNewPlaceForm && (
        <form
          onSubmit={handleCreatePlace}
          className="animate-fade-up mt-8 overflow-hidden glass-surface rounded-3xl p-6 sm:p-8 space-y-5"
        >
          <h3 className="font-serif text-2xl font-light text-parchment">
            Create a New Place Chapter
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-sand/80 mb-2">
                Destination Category Name
              </label>
              <input
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Islands, Deserts, Winter Cabins"
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-sm text-parchment placeholder:text-sand/40 focus:border-amberGlow focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-sand/80 mb-2">
                Poetic Tagline
              </label>
              <input
                value={newTagline}
                onChange={(e) => setNewTagline(e.target.value)}
                placeholder="A quiet feeling in one sentence..."
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-sm text-parchment placeholder:text-sand/40 focus:border-amberGlow focus:outline-none"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-sand/80 mb-2">
                Description
              </label>
              <input
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Why this place lives in your memory..."
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-sm text-parchment placeholder:text-sand/40 focus:border-amberGlow focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.2em] text-sand/80 mb-2">
                Cover Photograph (URL or Upload)
              </label>
              <div className="flex gap-2">
                <input
                  value={newCover}
                  onChange={(e) => setNewCover(e.target.value)}
                  className="flex-1 rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-sm text-parchment placeholder:text-sand/40 focus:border-amberGlow focus:outline-none"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-parchment/15 bg-obsidian/70 px-3.5 text-xs uppercase tracking-[0.14em] text-amberGlow hover:border-amberGlow">
                  <ImagePlus className="h-4 w-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const { url } = await uploadMediaFile(file, userId);
                      setNewCover(url);
                    }}
                  />
                </label>
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowNewPlaceForm(false)}
              className="rounded-full px-5 py-2.5 text-xs uppercase tracking-[0.18em] text-sand hover:text-parchment"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="rounded-full border border-amberGlow/60 bg-amberGlow/20 px-6 py-2.5 text-xs uppercase tracking-[0.2em] text-parchment hover:bg-amberGlow/30 disabled:opacity-50"
            >
              {creating ? 'Saving…' : 'Create Place'}
            </button>
          </div>
        </form>
      )}

      <div className="mt-10 sm:mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
        {places.map((place, index) => (
          <div
            key={place.id}
            onClick={() => onSelectPlace(place.slug)}
            className={`animate-fade-up group relative cursor-pointer overflow-hidden rounded-[22px] sm:rounded-[26px] border border-parchment/10 bg-midnight/70 shadow-glass transition-all duration-500 hover:border-amberGlow/45 active:scale-[0.99] ${
              index === 0 ? 'sm:col-span-2 lg:col-span-2 h-[300px] sm:h-[380px]' : 'h-[290px] sm:h-[380px]'
            }`}
            style={{ animationDelay: `${Math.min(index * 70, 350)}ms` }}
          >
            <ResolvedImage
              src={place.coverImage}
              alt={place.name}
              className="h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-[1.06]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/45 to-transparent" />

            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-8">
              <p className="text-[10px] uppercase tracking-[0.26em] text-amberGlow">
                Destination Experience
              </p>
              <h3 className="mt-2 font-serif text-3xl sm:text-4xl font-light text-parchment">
                {place.name}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm font-light text-sand/85">{place.tagline}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
