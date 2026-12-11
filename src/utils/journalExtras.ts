import { resolveMediaUrl, uploadMediaFile } from '../services/storageService';

const HERO_PINS_KEY = 'my_world_hero_pins_v1';
const TRIP_MOODS_KEY = 'my_world_trip_moods_v1';
const VOICE_NOTES_KEY = 'my_world_voice_notes_v1';

export const MOOD_PRESETS = [
  'Monsoon Mist',
  'Golden Hour',
  'High Altitude',
  'Coastal Calm',
  'Starlit Night',
  'Sacred Quiet',
  'Forest Canopy',
  'Winding Roads',
] as const;

export interface VoiceNoteItem {
  id: string;
  tripId: string;
  url: string;
  storagePath?: string;
  title: string;
  durationLabel: string;
  createdAt: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

// ---------------------------------------------------------------------------
// 3D Hero Globe Pinned Photographs
// ---------------------------------------------------------------------------
export interface HeroPinnedPhoto {
  url: string;
  title: string;
}

const DEFAULT_HERO_PINS: HeroPinnedPhoto[] = [
  { url: '/trips/hampta-pass/summit.jpg', title: 'Hampta Pass · 4,298m' },
  { url: '/trips/hampta-pass/descent-poster.jpg', title: 'Hampta Pass · The Descent' },
  { url: '/trips/hampta-pass/chika-campsite.jpg', title: 'Chika Campsite · Hampta Pass' },
  { url: '/trips/hampta-pass/key-monastery.jpg', title: 'Key Monastery · Spiti' },
  { url: '/trips/hampta-pass/chicham-bridge.jpg', title: 'Chicham Bridge · Spiti' },
  { url: '/trips/hampta-pass/meadow.jpg', title: 'Hampta Pass Trail' },
];

export function getHeroPinnedPhotos(): HeroPinnedPhoto[] {
  try {
    const raw = localStorage.getItem(HERO_PINS_KEY);
    if (raw === null) return DEFAULT_HERO_PINS;
    return JSON.parse(raw) as HeroPinnedPhoto[];
  } catch {
    return DEFAULT_HERO_PINS;
  }
}

export function isHeroPinned(url: string): boolean {
  return getHeroPinnedPhotos().some((p) => p.url === url);
}

export function toggleHeroPin(url: string, title: string): boolean {
  const existing = getHeroPinnedPhotos();
  const alreadyPinned = existing.some((p) => p.url === url);
  const next = alreadyPinned
    ? existing.filter((p) => p.url !== url)
    : [{ url, title }, ...existing].slice(0, 6);
  writeJson(HERO_PINS_KEY, next);
  return !alreadyPinned;
}

export function toggleTripHeroPins(items: HeroPinnedPhoto[]): boolean {
  const supported = items.filter(
    (item) => item.url && !/\.(heic|heif)(\?.*)?$/i.test(item.url)
  );
  if (supported.length === 0) return false;

  const existing = getHeroPinnedPhotos();
  const urls = new Set(supported.map((i) => i.url));
  const allPinned = supported.every((i) => existing.some((e) => e.url === i.url));

  const next = allPinned
    ? existing.filter((e) => !urls.has(e.url))
    : [
        ...supported,
        ...existing.filter((e) => !urls.has(e.url)),
      ].slice(0, 6);

  writeJson(HERO_PINS_KEY, next);
  return !allPinned;
}

// ---------------------------------------------------------------------------
// Trip Mood & Atmosphere Tags
// ---------------------------------------------------------------------------
export function getAllTripMoodsMap(): Record<string, string[]> {
  return readJson<Record<string, string[]>>(TRIP_MOODS_KEY, {});
}

export function getTripMoods(tripId: string): string[] {
  const map = getAllTripMoodsMap();
  return map[tripId] || [];
}

export function setTripMoods(tripId: string, moods: string[]): string[] {
  const map = getAllTripMoodsMap();
  const cleaned = Array.from(new Set(moods.map((m) => m.trim()).filter(Boolean)));
  if (cleaned.length === 0) {
    delete map[tripId];
  } else {
    map[tripId] = cleaned;
  }
  writeJson(TRIP_MOODS_KEY, map);
  return cleaned;
}

// ---------------------------------------------------------------------------
// Trip Voice Memos
// ---------------------------------------------------------------------------
export function getVoiceNotesForTrip(tripId: string): VoiceNoteItem[] {
  const all = readJson<VoiceNoteItem[]>(VOICE_NOTES_KEY, []);
  return all.filter((n) => n.tripId === tripId);
}

export async function addVoiceNoteToTrip(
  tripId: string,
  fileOrBlob: Blob | File,
  title: string,
  durationLabel: string,
  userId?: string
): Promise<VoiceNoteItem> {
  const file =
    fileOrBlob instanceof File
      ? fileOrBlob
      : new File([fileOrBlob], `voice-note-${Date.now()}.webm`, {
          type: fileOrBlob.type || 'audio/webm',
        });

  const { url, storagePath } = await uploadMediaFile(file, userId, `${tripId}-voice`);
  const item: VoiceNoteItem = {
    id: crypto.randomUUID(),
    tripId,
    url,
    storagePath,
    title: title.trim() || 'Voice Memo from the Road',
    durationLabel,
    createdAt: new Date().toISOString(),
  };

  const all = readJson<VoiceNoteItem[]>(VOICE_NOTES_KEY, []);
  writeJson(VOICE_NOTES_KEY, [item, ...all]);
  return item;
}

export function removeVoiceNote(noteId: string): void {
  const all = readJson<VoiceNoteItem[]>(VOICE_NOTES_KEY, []);
  writeJson(
    VOICE_NOTES_KEY,
    all.filter((n) => n.id !== noteId)
  );
}

export function removeAllVoiceNotesForTrip(tripId: string): void {
  const all = readJson<VoiceNoteItem[]>(VOICE_NOTES_KEY, []);
  writeJson(
    VOICE_NOTES_KEY,
    all.filter((n) => n.tripId !== tripId)
  );
}

export async function resolveVoiceUrl(url: string): Promise<string> {
  return resolveMediaUrl(url);
}
