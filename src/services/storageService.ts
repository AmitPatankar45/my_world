import { supabase, STORAGE_BUCKET, isSupabaseConfigured } from '../lib/supabase';
import { PlaceCollection, TripMemory, MediaItem, MemoryEntry } from '../types/memory';

const LOCAL_TRIPS_KEY = 'my_world_trips_v10';
const LOCAL_PLACES_KEY = 'my_world_places_v10';
const LOCAL_SEEDED_KEY = 'my_world_seeded_v10';
const LOCAL_DELETED_DEFAULT_KEY = 'my_world_deleted_defaults_v10';

const IDB_NAME = 'my_world_media_db';
const IDB_VERSION = 1;
const IDB_STORE = 'blobs';

const objectUrlCache = new Map<string, string>();

// ---------------------------------------------------------------------------
// IndexedDB Blob Storage (persistent local media for photos & videos)
// ---------------------------------------------------------------------------
function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, IDB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveBlobLocally(blob: Blob): Promise<string> {
  const id = crypto.randomUUID();
  const db = await openMediaDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  const key = `idb://${id}`;
  objectUrlCache.set(key, URL.createObjectURL(blob));
  return key;
}

async function deleteLocalBlob(key: string): Promise<void> {
  if (!key.startsWith('idb://')) return;
  const id = key.slice(6);
  const cached = objectUrlCache.get(key);
  if (cached) {
    URL.revokeObjectURL(cached);
    objectUrlCache.delete(key);
  }
  const db = await openMediaDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function resolveMediaUrl(url: string): Promise<string> {
  if (!url) return '';
  if (!url.startsWith('idb://')) return url;
  const cached = objectUrlCache.get(url);
  if (cached) return cached;

  const id = url.slice(6);
  try {
    const db = await openMediaDB();
    const blob = await new Promise<Blob | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(req.result as Blob | undefined);
      req.onerror = () => reject(req.error);
    });
    if (!blob) return '';
    const objectUrl = URL.createObjectURL(blob);
    objectUrlCache.set(url, objectUrl);
    return objectUrl;
  } catch {
    return '';
  }
}

// ---------------------------------------------------------------------------
// Media Upload (Supabase Storage when authenticated, otherwise IndexedDB)
// ---------------------------------------------------------------------------
export async function uploadMediaFile(
  file: File,
  userId?: string,
  tripId = 'general'
): Promise<{ url: string; storagePath?: string }> {
  if (isSupabaseConfigured && supabase && userId) {
    const ext = file.name.split('.').pop() || 'bin';
    const filePath = `${userId}/${tripId}/${crypto.randomUUID()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw uploadError;
    }

    const { data: signedData, error: signError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(filePath, 60 * 60 * 24 * 365);

    if (signError || !signedData?.signedUrl) {
      const { data: publicData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(filePath);
      return { url: publicData.publicUrl, storagePath: filePath };
    }

    return { url: signedData.signedUrl, storagePath: filePath };
  }

  const localUrl = await saveBlobLocally(file);
  return { url: localUrl };
}

// ---------------------------------------------------------------------------
// Local Persistence Helpers
// ---------------------------------------------------------------------------
export function readLocalTrips(): TripMemory[] {
  try {
    const raw = localStorage.getItem(LOCAL_TRIPS_KEY);
    return raw ? (JSON.parse(raw) as TripMemory[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalTrips(trips: TripMemory[]): void {
  localStorage.setItem(LOCAL_TRIPS_KEY, JSON.stringify(trips));
}

export function readLocalPlaces(): PlaceCollection[] {
  try {
    const raw = localStorage.getItem(LOCAL_PLACES_KEY);
    return raw ? (JSON.parse(raw) as PlaceCollection[]) : [];
  } catch {
    return [];
  }
}

export function writeLocalPlaces(places: PlaceCollection[]): void {
  localStorage.setItem(LOCAL_PLACES_KEY, JSON.stringify(places));
}

export function hasSeededLocally(): boolean {
  return localStorage.getItem(LOCAL_SEEDED_KEY) === 'true';
}

export function markSeededLocally(): void {
  localStorage.setItem(LOCAL_SEEDED_KEY, 'true');
}

// ---------------------------------------------------------------------------
// Unified Load / Save / Delete Operations (Supabase + Local Fallback)
// ---------------------------------------------------------------------------
export async function loadJournalData(
  defaultPlaces: PlaceCollection[],
  defaultTrips: TripMemory[],
  userId?: string
): Promise<{ places: PlaceCollection[]; trips: TripMemory[] }> {
  if (isSupabaseConfigured && supabase && userId) {
    const [placesRes, tripsRes, mediaRes, entriesRes] = await Promise.all([
      supabase.from('places').select('*').order('created_at', { ascending: true }),
      supabase.from('trips').select('*').order('visit_date', { ascending: false }),
      supabase.from('trip_media').select('*').order('sort_order', { ascending: true }),
      supabase.from('trip_entries').select('*').order('sort_order', { ascending: true }),
    ]);

    if (!placesRes.error && !tripsRes.error) {
      let places: PlaceCollection[] = (placesRes.data || []).map((p) => ({
        id: p.id,
        slug: p.slug,
        name: p.name,
        tagline: p.tagline,
        description: p.description,
        coverImage: p.cover_image,
        createdAt: p.created_at,
      }));

      // Seed starter places & curated memories for a brand new user vault
      if (places.length === 0 && (tripsRes.data || []).length === 0) {
        for (const place of defaultPlaces) {
          await savePlace(place, userId);
        }
        for (const trip of defaultTrips) {
          await saveTrip({ ...trip, userId }, userId);
        }
        places = defaultPlaces;
        return { places, trips: defaultTrips };
      }

      const mediaByTrip = new Map<string, MediaItem[]>();
      for (const m of mediaRes.data || []) {
        let resolvedUrl = m.url as string;
        if (m.storage_path) {
          const { data: signed } = await supabase.storage
            .from(STORAGE_BUCKET)
            .createSignedUrl(m.storage_path, 60 * 60 * 24 * 7);
          if (signed?.signedUrl) {
            resolvedUrl = signed.signedUrl;
          }
        }
        const list = mediaByTrip.get(m.trip_id) || [];
        list.push({
          id: m.id,
          type: m.media_type,
          url: resolvedUrl,
          storagePath: m.storage_path || undefined,
          caption: m.caption,
          story: m.story || undefined,
          takenAt: m.taken_at || undefined,
          aspectRatio: m.aspect_ratio || 'landscape',
        });
        mediaByTrip.set(m.trip_id, list);
      }

      const entriesByTrip = new Map<string, MemoryEntry[]>();
      for (const e of entriesRes.data || []) {
        const list = entriesByTrip.get(e.trip_id) || [];
        list.push({
          id: e.id,
          title: e.title,
          dateLabel: e.date_label,
          story: e.story,
          specialMoment: e.special_moment || undefined,
        });
        entriesByTrip.set(e.trip_id, list);
      }

      const trips: TripMemory[] = (tripsRes.data || []).map((t) => ({
        id: t.id,
        tripName: t.trip_name,
        destinationName: t.destination_name,
        locationName: t.location_name,
        placeSlug: t.place_slug,
        visitDate: t.visit_date,
        dateDisplay: t.date_display,
        shortMemory: t.short_memory,
        description: t.description,
        coverImage: t.cover_image,
        media: mediaByTrip.get(t.id) || [],
        memories: entriesByTrip.get(t.id) || [],
        isShared: t.is_shared,
        shareId: t.share_id || undefined,
        userId: t.user_id,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      }));

      return { places, trips };
    }
  }

  // Local IndexedDB + localStorage mode
  if (!hasSeededLocally()) {
    // Preserve any custom trips the user manually added under v9 while updating seeded data
    let customTrips: TripMemory[] = [];
    try {
      const prevRaw = localStorage.getItem('my_world_trips_v9');
      if (prevRaw) {
        const prevTrips = JSON.parse(prevRaw) as TripMemory[];
        const defaultIds = new Set(defaultTrips.map((t) => t.id));
        const removedSeedIds = new Set(['22222222-2222-4222-8222-222222222103']);
        customTrips = prevTrips.filter(
          (t) => !defaultIds.has(t.id) && !removedSeedIds.has(t.id)
        );
      }
    } catch {
      customTrips = [];
    }

    for (const v of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9']) {
      localStorage.removeItem(`my_world_trips_${v}`);
      localStorage.removeItem(`my_world_places_${v}`);
      localStorage.removeItem(`my_world_seeded_${v}`);
      localStorage.removeItem(`my_world_deleted_defaults_${v}`);
    }

    const seenIds = new Set<string>();
    const mergedTrips = [...customTrips, ...defaultTrips].filter((t) => {
      if (seenIds.has(t.id)) return false;
      seenIds.add(t.id);
      return true;
    });
    writeLocalPlaces(defaultPlaces);
    writeLocalTrips(mergedTrips);
    markSeededLocally();
    return { places: defaultPlaces, trips: mergedTrips };
  }

  // Ensure any newly added default trips (like Kalavanti Durg) appear even if already seeded,
  // unless the user explicitly deleted them.
  const localPlaces = readLocalPlaces();
  const localTrips = readLocalTrips();
  let deletedDefaults: string[] = [];
  try {
    const rawDel = localStorage.getItem(LOCAL_DELETED_DEFAULT_KEY);
    deletedDefaults = rawDel ? (JSON.parse(rawDel) as string[]) : [];
  } catch {
    deletedDefaults = [];
  }
  const deletedSet = new Set(deletedDefaults);
  const defaultTripMap = new Map(defaultTrips.map((t) => [t.id, t]));
  const existingTripIds = new Set(localTrips.map((t) => t.id));
  const missingDefaults = defaultTrips.filter(
    (t) => !existingTripIds.has(t.id) && !deletedSet.has(t.id)
  );

  // Also append any newly added seed photos/memories to existing default trips
  let tripsUpdated = missingDefaults.length > 0;
  const mergedExisting = localTrips.map((trip) => {
    const def = defaultTripMap.get(trip.id);
    if (!def) return trip;
    const existingMediaIds = new Set(trip.media.map((m) => m.id));
    const newMedia = def.media.filter((m) => !existingMediaIds.has(m.id));
    const existingMemIds = new Set(trip.memories.map((m) => m.id));
    const newMemories = def.memories.filter((m) => !existingMemIds.has(m.id));
    if (newMedia.length > 0 || newMemories.length > 0) {
      tripsUpdated = true;
      return {
        ...trip,
        locationName: def.locationName,
        media: [...trip.media, ...newMedia],
        memories: [...trip.memories, ...newMemories],
      };
    }
    return trip;
  });

  const syncedTrips =
    missingDefaults.length > 0 ? [...missingDefaults, ...mergedExisting] : mergedExisting;
  if (tripsUpdated) {
    writeLocalTrips(syncedTrips);
  }

  // Upgrade any placeholder Unsplash place covers to the user's real local covers when available
  let placesUpdated = false;
  const defaultPlaceMap = new Map(defaultPlaces.map((p) => [p.slug, p]));
  const syncedPlaces = (localPlaces.length > 0 ? localPlaces : defaultPlaces).map((p) => {
    const def = defaultPlaceMap.get(p.slug);
    if (def && p.coverImage.includes('images.unsplash.com') && !def.coverImage.includes('images.unsplash.com')) {
      placesUpdated = true;
      return { ...p, coverImage: def.coverImage, description: def.description };
    }
    return p;
  });
  if (placesUpdated) {
    writeLocalPlaces(syncedPlaces);
  }

  return {
    places: syncedPlaces,
    trips: syncedTrips,
  };
}

export async function loadSharedTripByShareId(shareId: string): Promise<TripMemory | null> {
  if (isSupabaseConfigured && supabase) {
    const { data: t, error } = await supabase
      .from('trips')
      .select('*')
      .eq('share_id', shareId)
      .eq('is_shared', true)
      .maybeSingle();

    if (!error && t) {
      const [mediaRes, entriesRes] = await Promise.all([
        supabase.from('trip_media').select('*').eq('trip_id', t.id).order('sort_order'),
        supabase.from('trip_entries').select('*').eq('trip_id', t.id).order('sort_order'),
      ]);

      return {
        id: t.id,
        tripName: t.trip_name,
        destinationName: t.destination_name,
        locationName: t.location_name,
        placeSlug: t.place_slug,
        visitDate: t.visit_date,
        dateDisplay: t.date_display,
        shortMemory: t.short_memory,
        description: t.description,
        coverImage: t.cover_image,
        media: (mediaRes.data || []).map((m) => ({
          id: m.id,
          type: m.media_type,
          url: m.url,
          storagePath: m.storage_path || undefined,
          caption: m.caption,
          story: m.story || undefined,
          takenAt: m.taken_at || undefined,
          aspectRatio: m.aspect_ratio || 'landscape',
        })),
        memories: (entriesRes.data || []).map((e) => ({
          id: e.id,
          title: e.title,
          dateLabel: e.date_label,
          story: e.story,
          specialMoment: e.special_moment || undefined,
        })),
        isShared: t.is_shared,
        shareId: t.share_id || undefined,
        userId: t.user_id,
        createdAt: t.created_at,
        updatedAt: t.updated_at,
      };
    }
  }

  const local = readLocalTrips().find((t) => t.shareId === shareId && t.isShared);
  return local || null;
}

export async function savePlace(place: PlaceCollection, userId?: string): Promise<PlaceCollection> {
  if (isSupabaseConfigured && supabase && userId) {
    const { error } = await supabase.from('places').upsert(
      {
        id: place.id,
        user_id: userId,
        slug: place.slug,
        name: place.name,
        tagline: place.tagline,
        description: place.description,
        cover_image: place.coverImage,
        created_at: place.createdAt,
      },
      { onConflict: 'user_id,slug' }
    );
    if (error) throw error;
    return place;
  }

  const existing = readLocalPlaces();
  const idx = existing.findIndex((p) => p.id === place.id || p.slug === place.slug);
  const next =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? place : p))
      : [...existing, place];
  writeLocalPlaces(next);
  return place;
}

export async function saveTrip(trip: TripMemory, userId?: string): Promise<TripMemory> {
  const updatedTrip: TripMemory = {
    ...trip,
    updatedAt: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase && userId) {
    const { error: tripErr } = await supabase.from('trips').upsert({
      id: updatedTrip.id,
      user_id: userId,
      trip_name: updatedTrip.tripName,
      destination_name: updatedTrip.destinationName,
      location_name: updatedTrip.locationName,
      place_slug: updatedTrip.placeSlug,
      visit_date: updatedTrip.visitDate,
      date_display: updatedTrip.dateDisplay,
      short_memory: updatedTrip.shortMemory,
      description: updatedTrip.description,
      cover_image: updatedTrip.coverImage,
      is_shared: updatedTrip.isShared,
      share_id: updatedTrip.shareId || null,
      created_at: updatedTrip.createdAt,
      updated_at: updatedTrip.updatedAt,
    });
    if (tripErr) throw tripErr;

    await Promise.all([
      supabase.from('trip_media').delete().eq('trip_id', updatedTrip.id),
      supabase.from('trip_entries').delete().eq('trip_id', updatedTrip.id),
    ]);

    if (updatedTrip.media.length > 0) {
      const { error: mediaErr } = await supabase.from('trip_media').insert(
        updatedTrip.media.map((m, idx) => ({
          id: m.id,
          trip_id: updatedTrip.id,
          user_id: userId,
          media_type: m.type,
          url: m.url,
          storage_path: m.storagePath || null,
          caption: m.caption,
          story: m.story || null,
          taken_at: m.takenAt || null,
          aspect_ratio: m.aspectRatio || 'landscape',
          sort_order: idx,
        }))
      );
      if (mediaErr) throw mediaErr;
    }

    if (updatedTrip.memories.length > 0) {
      const { error: entryErr } = await supabase.from('trip_entries').insert(
        updatedTrip.memories.map((e, idx) => ({
          id: e.id,
          trip_id: updatedTrip.id,
          user_id: userId,
          title: e.title,
          date_label: e.dateLabel,
          story: e.story,
          special_moment: e.specialMoment || null,
          sort_order: idx,
        }))
      );
      if (entryErr) throw entryErr;
    }

    return updatedTrip;
  }

  const existing = readLocalTrips();
  const idx = existing.findIndex((t) => t.id === updatedTrip.id);
  const next =
    idx >= 0
      ? existing.map((t, i) => (i === idx ? updatedTrip : t))
      : [updatedTrip, ...existing];
  writeLocalTrips(next);
  return updatedTrip;
}

export async function deleteTrip(trip: TripMemory, userId?: string): Promise<void> {
  if (isSupabaseConfigured && supabase && userId) {
    const paths = trip.media.map((m) => m.storagePath).filter((p): p is string => Boolean(p));
    if (paths.length > 0) {
      await supabase.storage.from(STORAGE_BUCKET).remove(paths);
    }
    const { error } = await supabase.from('trips').delete().eq('id', trip.id);
    if (error) throw error;
    return;
  }

  // Clean up local IndexedDB blobs
  await deleteLocalBlob(trip.coverImage);
  await Promise.all(trip.media.map((m) => deleteLocalBlob(m.url)));

  try {
    const rawDel = localStorage.getItem(LOCAL_DELETED_DEFAULT_KEY);
    const deleted = rawDel ? (JSON.parse(rawDel) as string[]) : [];
    if (!deleted.includes(trip.id)) {
      localStorage.setItem(LOCAL_DELETED_DEFAULT_KEY, JSON.stringify([...deleted, trip.id]));
    }
  } catch {
    // ignore storage errors
  }

  const existing = readLocalTrips();
  writeLocalTrips(existing.filter((t) => t.id !== trip.id));
}
