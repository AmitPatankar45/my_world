import { useState } from 'react';
import {
  ArrowLeft,
  Film,
  ImagePlus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { MediaItem, MemoryEntry, PlaceCollection, TripMemory } from '../types/memory';
import { uploadMediaFile } from '../services/storageService';
import { getTripMoods, MOOD_PRESETS, setTripMoods } from '../utils/journalExtras';
import { normalizeUploadedImage } from '../utils/mediaHelpers';
import { ResolvedImage, ResolvedVideo } from './ResolvedMedia';

interface MemoryComposerProps {
  places: PlaceCollection[];
  initialTrip?: TripMemory | null;
  preselectedPlaceSlug?: string | null;
  userId?: string;
  onSaveTrip: (trip: TripMemory, newPlace?: PlaceCollection) => Promise<void>;
  onCancel: () => void;
}

function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '';
  const date = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export function MemoryComposer({
  places,
  initialTrip,
  preselectedPlaceSlug,
  userId,
  onSaveTrip,
  onCancel,
}: MemoryComposerProps) {
  const isEditing = Boolean(initialTrip);

  const [tripName, setTripName] = useState(initialTrip?.tripName || '');
  const [destinationName, setDestinationName] = useState(initialTrip?.destinationName || '');
  const [locationName, setLocationName] = useState(initialTrip?.locationName || '');
  const [visitDate, setVisitDate] = useState(
    initialTrip?.visitDate || new Date().toISOString().slice(0, 10)
  );
  const [placeMode, setPlaceMode] = useState<'existing' | 'new'>('existing');
  const [placeSlug, setPlaceSlug] = useState(
    initialTrip?.placeSlug || preselectedPlaceSlug || places[0]?.slug || 'hidden-gems'
  );
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceTagline, setNewPlaceTagline] = useState('');

  const [shortMemory, setShortMemory] = useState(initialTrip?.shortMemory || '');
  const [description, setDescription] = useState(initialTrip?.description || '');
  const [selectedMoods, setSelectedMoods] = useState<string[]>(() =>
    initialTrip ? getTripMoods(initialTrip.id) : []
  );
  const [coverImage, setCoverImage] = useState(initialTrip?.coverImage || '');

  const [media, setMedia] = useState<MediaItem[]>(initialTrip?.media || []);
  const [memories, setMemories] = useState<MemoryEntry[]>(
    initialTrip?.memories?.length
      ? initialTrip.memories
      : [
          {
            id: crypto.randomUUID(),
            title: '',
            dateLabel: '',
            story: '',
            specialMoment: '',
          },
        ]
  );

  const [externalPhotoUrl, setExternalPhotoUrl] = useState('');
  const [externalVideoUrl, setExternalVideoUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const tripIdRef = initialTrip?.id || crypto.randomUUID();

  const handleFilesSelected = async (
    files: FileList | null,
    kind: 'photo' | 'video'
  ) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    setErrorMsg(null);
    try {
      const added: MediaItem[] = [];
      for (const rawFile of Array.from(files)) {
        const file = kind === 'photo' ? await normalizeUploadedImage(rawFile) : rawFile;
        const { url, storagePath } = await uploadMediaFile(file, userId, tripIdRef);
        added.push({
          id: crypto.randomUUID(),
          type: kind,
          url,
          storagePath,
          caption: rawFile.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' '),
          story: '',
          takenAt: formatDateDisplay(visitDate),
          aspectRatio: 'landscape',
        });
      }
      setMedia((prev) => {
        const next = [...prev, ...added];
        if (!coverImage && kind === 'photo' && added[0]) {
          setCoverImage(added[0].url);
        }
        return next;
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to process selected media.');
    } finally {
      setUploading(false);
    }
  };

  const handleAddExternalUrl = (kind: 'photo' | 'video') => {
    const raw = kind === 'photo' ? externalPhotoUrl.trim() : externalVideoUrl.trim();
    if (!raw) return;
    const item: MediaItem = {
      id: crypto.randomUUID(),
      type: kind,
      url: raw,
      caption: '',
      story: '',
      takenAt: formatDateDisplay(visitDate),
      aspectRatio: 'landscape',
    };
    setMedia((prev) => [...prev, item]);
    if (kind === 'photo') {
      if (!coverImage) setCoverImage(raw);
      setExternalPhotoUrl('');
    } else {
      setExternalVideoUrl('');
    }
  };

  const updateMediaField = (id: string, field: 'caption' | 'story', value: string) => {
    setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  const removeMedia = (id: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== id));
  };

  const addMemoryEntry = () => {
    setMemories((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: '',
        dateLabel: '',
        story: '',
        specialMoment: '',
      },
    ]);
  };

  const updateMemoryEntry = (
    id: string,
    field: keyof MemoryEntry,
    value: string
  ) => {
    setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)));
  };

  const removeMemoryEntry = (id: string) => {
    setMemories((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!tripName.trim() || !destinationName.trim()) {
      setErrorMsg('Please enter both a trip name and destination.');
      return;
    }

    setSaving(true);
    try {
      let resolvedPlaceSlug = placeSlug;
      let newPlace: PlaceCollection | undefined;

      if (placeMode === 'new' && newPlaceName.trim()) {
        resolvedPlaceSlug =
          newPlaceName
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '') || `place-${Date.now()}`;

        const fallbackCover =
          coverImage ||
          media.find((m) => m.type === 'photo')?.url ||
          'https://images.unsplash.com/photo-1501785888041-af3ef285b470?auto=format&fit=crop&w=1800&q=85';

        newPlace = {
          id: crypto.randomUUID(),
          slug: resolvedPlaceSlug,
          name: newPlaceName.trim(),
          tagline: newPlaceTagline.trim() || 'A quiet world kept close.',
          description: description.trim() || shortMemory.trim() || 'Collected memories.',
          coverImage: fallbackCover,
          createdAt: new Date().toISOString(),
        };
      }

      const firstPhoto = media.find((m) => m.type === 'photo')?.url;
      const selectedPlaceCover = places.find((p) => p.slug === resolvedPlaceSlug)?.coverImage;
      const finalCover =
        coverImage ||
        firstPhoto ||
        selectedPlaceCover ||
        'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1800&q=85';

      const cleanedMemories = memories.filter(
        (m) => m.title.trim() || m.story.trim() || (m.specialMoment || '').trim()
      );

      const payload: TripMemory = {
        id: initialTrip?.id || tripIdRef,
        tripName: tripName.trim(),
        destinationName: destinationName.trim(),
        locationName: locationName.trim() || destinationName.trim(),
        placeSlug: resolvedPlaceSlug,
        visitDate,
        dateDisplay: formatDateDisplay(visitDate),
        shortMemory:
          shortMemory.trim() ||
          description.trim().slice(0, 140) ||
          'A quiet moment remembered.',
        description: description.trim() || shortMemory.trim(),
        coverImage: finalCover,
        media,
        memories: cleanedMemories,
        isShared: initialTrip?.isShared ?? false,
        shareId: initialTrip?.shareId,
        userId: initialTrip?.userId || userId,
        createdAt: initialTrip?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setTripMoods(payload.id, selectedMoods);
      await onSaveTrip(payload, newPlace);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not save this memory.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="animate-fade-up relative z-10 mx-auto max-w-4xl px-5 sm:px-10 pt-24 sm:pt-32 pb-32 sm:pb-36">
      <div className="flex items-center justify-between gap-4 mb-10">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 rounded-full glass-pill px-4 py-2 text-[11px] uppercase tracking-[0.2em] text-parchment hover:text-amberGlow"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <span className="text-[11px] uppercase tracking-[0.26em] text-amberGlow">
          {isEditing ? 'Edit Memory' : 'New Journal Chapter'}
        </span>
      </div>

      <div className="space-y-3 mb-10">
        <h1 className="font-serif text-4xl sm:text-5xl font-light text-parchment">
          {isEditing ? 'Refine This Memory' : 'Preserve a Journey'}
        </h1>
        <p className="text-sm sm:text-base font-light text-sand/85">
          Add a recent adventure or an older trip from years past—complete with photos, films,
          and personal notes.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-10">
        {errorMsg && (
          <div className="rounded-2xl border border-red-400/40 bg-red-500/10 px-5 py-4 text-sm text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Section 1: Journey Essence */}
        <div className="glass-surface rounded-3xl p-5 sm:p-8 space-y-6">
          <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
            01 · Destination & Dates
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs uppercase tracking-[0.16em] text-sand/80 mb-2">
                Trip Name *
              </label>
              <input
                required
                value={tripName}
                onChange={(e) => setTripName(e.target.value)}
                placeholder="e.g., Lanterns After Rain in Gion"
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.16em] text-sand/80 mb-2">
                Destination *
              </label>
              <input
                required
                value={destinationName}
                onChange={(e) => setDestinationName(e.target.value)}
                placeholder="e.g., Kyoto, Japan"
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.16em] text-sand/80 mb-2">
                Location / Neighborhood
              </label>
              <input
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                placeholder="e.g., Higashiyama & Arashiyama"
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-[0.16em] text-sand/80 mb-2">
                Visit Date (Any Year) *
              </label>
              <input
                type="date"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment focus:border-amberGlow focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs uppercase tracking-[0.16em] text-sand/80">
                Place Collection
              </label>
              <button
                type="button"
                onClick={() => setPlaceMode((m) => (m === 'existing' ? 'new' : 'existing'))}
                className="text-[11px] uppercase tracking-[0.18em] text-amberGlow hover:underline"
              >
                {placeMode === 'existing' ? '+ Create New Destination' : 'Choose Existing Place'}
              </button>
            </div>

            {placeMode === 'existing' ? (
              <div className="flex flex-wrap gap-2">
                {places.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPlaceSlug(p.slug)}
                    className={`min-h-[40px] rounded-full px-4 py-2 text-xs tracking-[0.12em] transition-all ${
                      placeSlug === p.slug
                        ? 'border border-amberGlow bg-amberGlow/20 text-parchment'
                        : 'border border-parchment/15 bg-obsidian/60 text-sand/80 hover:border-parchment/30'
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  value={newPlaceName}
                  onChange={(e) => setNewPlaceName(e.target.value)}
                  placeholder="New place name (e.g., Northern Islands)"
                  className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                />
                <input
                  value={newPlaceTagline}
                  onChange={(e) => setNewPlaceTagline(e.target.value)}
                  placeholder="Short poetic tagline..."
                  className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Personal Story */}
        <div className="glass-surface rounded-3xl p-5 sm:p-8 space-y-6">
          <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
            02 · The Feeling & Story
          </p>

          <div>
            <label className="block text-xs uppercase tracking-[0.16em] text-sand/80 mb-2">
              Short Poetic Memory (Shown on Gallery Card)
            </label>
            <input
              value={shortMemory}
              onChange={(e) => setShortMemory(e.target.value)}
              placeholder="One or two lines that bring this moment straight back..."
              className="w-full rounded-xl border border-parchment/15 bg-obsidian/70 px-4 py-3 text-base sm:text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-[0.16em] text-sand/80 mb-2">
              Full Personal Description
            </label>
            <textarea
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What did the air feel like? Who were you with? What made it unforgettable?"
              className="w-full rounded-2xl border border-parchment/15 bg-obsidian/70 px-4 py-3.5 text-base sm:text-sm leading-relaxed text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
            />
          </div>

          <div className="space-y-2.5">
            <label className="block text-xs uppercase tracking-[0.16em] text-sand/80">
              Mood & Atmosphere (Optional)
            </label>
            <div className="flex flex-wrap gap-2">
              {MOOD_PRESETS.map((mood) => {
                const active = selectedMoods.includes(mood);
                return (
                  <button
                    key={mood}
                    type="button"
                    onClick={() =>
                      setSelectedMoods((prev) =>
                        prev.includes(mood) ? prev.filter((m) => m !== mood) : [...prev, mood]
                      )
                    }
                    className={`min-h-[38px] rounded-full px-3.5 py-1.5 text-[11px] uppercase tracking-[0.14em] transition-all ${
                      active
                        ? 'border border-amberGlow/60 bg-amberGlow/20 text-parchment'
                        : 'border border-parchment/15 bg-obsidian/60 text-sand/75 hover:border-parchment/30 hover:text-parchment'
                    }`}
                  >
                    {mood}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Section 3: Photographs & Videos */}
        <div className="glass-surface rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
              03 · Photographs & Videos
            </p>
            {uploading && (
              <span className="text-xs uppercase tracking-[0.2em] text-goldSoft animate-pulse">
                Preserving media…
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-parchment/25 bg-obsidian/45 p-7 text-center transition-all hover:border-amberGlow/70 hover:bg-amberGlow/5">
              <ImagePlus className="h-7 w-7 text-amberGlow transition-transform group-hover:scale-110" />
              <span className="mt-3 text-xs uppercase tracking-[0.2em] text-parchment">
                Upload Photographs
              </span>
              <span className="mt-1 text-xs font-light text-sand/65">
                Select multiple photos from your device
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFilesSelected(e.target.files, 'photo')}
                className="hidden"
              />
            </label>

            <label className="group flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-parchment/25 bg-obsidian/45 p-7 text-center transition-all hover:border-amberGlow/70 hover:bg-amberGlow/5">
              <Film className="h-7 w-7 text-amberGlow transition-transform group-hover:scale-110" />
              <span className="mt-3 text-xs uppercase tracking-[0.2em] text-parchment">
                Upload Travel Videos
              </span>
              <span className="mt-1 text-xs font-light text-sand/65">
                Add MP4, MOV, or WebM clips from your device
              </span>
              <input
                type="file"
                accept="video/*"
                multiple
                onChange={(e) => handleFilesSelected(e.target.files, 'video')}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex gap-2">
              <input
                value={externalPhotoUrl}
                onChange={(e) => setExternalPhotoUrl(e.target.value)}
                placeholder="Or paste photo URL..."
                className="flex-1 rounded-xl border border-parchment/15 bg-obsidian/70 px-3.5 py-2.5 text-xs text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddExternalUrl('photo')}
                className="rounded-xl border border-parchment/20 px-3.5 text-xs uppercase tracking-[0.14em] text-parchment hover:border-amberGlow"
              >
                Add
              </button>
            </div>

            <div className="flex gap-2">
              <input
                value={externalVideoUrl}
                onChange={(e) => setExternalVideoUrl(e.target.value)}
                placeholder="Or paste video URL..."
                className="flex-1 rounded-xl border border-parchment/15 bg-obsidian/70 px-3.5 py-2.5 text-xs text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleAddExternalUrl('video')}
                className="rounded-xl border border-parchment/20 px-3.5 text-xs uppercase tracking-[0.14em] text-parchment hover:border-amberGlow"
              >
                Add
              </button>
            </div>
          </div>

          {media.length > 0 && (
            <div className="space-y-4 pt-2">
              {media.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-parchment/10 bg-obsidian/60 p-4"
                >
                  <div className="h-28 w-full sm:w-40 shrink-0 overflow-hidden rounded-xl bg-midnight">
                    {item.type === 'photo' ? (
                      <ResolvedImage
                        src={item.url}
                        alt={item.caption || 'Preview'}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ResolvedVideo
                        src={item.url}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>

                  <div className="flex-1 space-y-2.5">
                    <input
                      value={item.caption}
                      onChange={(e) => updateMediaField(item.id, 'caption', e.target.value)}
                      placeholder="Photo / video caption..."
                      className="w-full rounded-lg border border-parchment/10 bg-midnight/70 px-3 py-2 text-xs text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                    />
                    <input
                      value={item.story || ''}
                      onChange={(e) => updateMediaField(item.id, 'story', e.target.value)}
                      placeholder="Personal memory behind this frame (optional)..."
                      className="w-full rounded-lg border border-parchment/10 bg-midnight/70 px-3 py-2 text-xs text-sand placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                    />

                    <div className="flex items-center justify-between pt-1">
                      {item.type === 'photo' ? (
                        <button
                          type="button"
                          onClick={() => setCoverImage(item.url)}
                          className={`text-[10px] uppercase tracking-[0.18em] ${
                            coverImage === item.url
                              ? 'text-amberGlow'
                              : 'text-sand/65 hover:text-parchment'
                          }`}
                        >
                          {coverImage === item.url ? '★ Cover Photograph' : 'Set as Cover'}
                        </button>
                      ) : (
                        <span className="text-[10px] uppercase tracking-[0.18em] text-amberGlow/80">
                          Travel Video
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => removeMedia(item.id)}
                        className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.16em] text-red-300/75 hover:text-red-300"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Section 4: Multiple Personal Memories from This Trip */}
        <div className="glass-surface rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex items-center justify-between">
            <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow">
              04 · Special Moments & Memories
            </p>
            <button
              type="button"
              onClick={addMemoryEntry}
              className="inline-flex items-center gap-1.5 rounded-full border border-parchment/20 px-4 py-1.5 text-[11px] uppercase tracking-[0.16em] text-parchment hover:border-amberGlow/60"
            >
              <Plus className="h-3.5 w-3.5 text-amberGlow" />
              Add Moment
            </button>
          </div>

          <div className="space-y-5">
            {memories.map((entry, idx) => (
              <div
                key={entry.id}
                className="rounded-2xl border border-parchment/10 bg-obsidian/55 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-amberGlow">
                    <Sparkles className="h-3 w-3" />
                    Moment 0{idx + 1}
                  </span>
                  {memories.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeMemoryEntry(entry.id)}
                      className="text-[10px] uppercase tracking-[0.16em] text-sand/60 hover:text-red-300"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    value={entry.title}
                    onChange={(e) => updateMemoryEntry(entry.id, 'title', e.target.value)}
                    placeholder="Memory title (e.g., Tea Beneath Desert Stars)"
                    className="w-full rounded-xl border border-parchment/10 bg-midnight/70 px-3.5 py-2.5 text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                  />
                  <input
                    value={entry.dateLabel}
                    onChange={(e) => updateMemoryEntry(entry.id, 'dateLabel', e.target.value)}
                    placeholder="When (e.g., Day Two · Dawn)"
                    className="w-full rounded-xl border border-parchment/10 bg-midnight/70 px-3.5 py-2.5 text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                  />
                </div>

                <textarea
                  rows={3}
                  value={entry.story}
                  onChange={(e) => updateMemoryEntry(entry.id, 'story', e.target.value)}
                  placeholder="Write the memory as if telling it to your future self..."
                  className="w-full rounded-xl border border-parchment/10 bg-midnight/70 px-3.5 py-2.5 text-sm text-parchment placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                />

                <input
                  value={entry.specialMoment || ''}
                  onChange={(e) => updateMemoryEntry(entry.id, 'specialMoment', e.target.value)}
                  placeholder="Highlight / small sensory detail to never forget..."
                  className="w-full rounded-xl border border-parchment/10 bg-midnight/70 px-3.5 py-2.5 text-xs italic text-goldSoft placeholder:text-sand/35 focus:border-amberGlow focus:outline-none"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-end gap-3 sm:gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-full px-6 py-3.5 text-center text-xs uppercase tracking-[0.2em] text-sand hover:text-parchment"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving || uploading}
            className="inline-flex min-h-[50px] items-center justify-center gap-2.5 rounded-full border border-amberGlow/60 bg-gradient-to-r from-amberGlow/25 to-amberGlow/10 px-8 py-3.5 text-xs uppercase tracking-[0.22em] text-parchment shadow-glow transition-all hover:bg-amberGlow/30 disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-amberGlow" />
            {saving ? 'Saving to Journal…' : isEditing ? 'Update Memory' : 'Save Memory'}
          </button>
        </div>
      </form>
    </section>
  );
}
