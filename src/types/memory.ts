export type NavSection = 'home' | 'memories' | 'places' | 'add';

export interface MediaItem {
  id: string;
  type: 'photo' | 'video';
  url: string;
  storagePath?: string;
  caption: string;
  story?: string;
  takenAt?: string;
  aspectRatio?: 'portrait' | 'landscape' | 'square';
}

export interface MemoryEntry {
  id: string;
  title: string;
  dateLabel: string;
  story: string;
  specialMoment?: string;
}

export interface PlaceCollection {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  coverImage: string;
  createdAt: string;
}

export interface TripMemory {
  id: string;
  tripName: string;
  destinationName: string;
  locationName: string;
  placeSlug: string;
  visitDate: string; // YYYY-MM-DD (supports historical years)
  dateDisplay: string;
  shortMemory: string;
  description: string;
  coverImage: string;
  media: MediaItem[];
  memories: MemoryEntry[];
  isShared: boolean;
  shareId?: string;
  userId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface LightboxState {
  isOpen: boolean;
  items: MediaItem[];
  initialIndex: number;
  tripTitle?: string;
  locationName?: string;
  initialAutoPlay?: boolean;
}
