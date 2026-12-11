import { useCallback, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { DEFAULT_PLACES, DEFAULT_TRIPS } from './data/seedMemories';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { usePrefersReducedMotion } from './hooks/useMotion';
import {
  deleteTrip,
  loadJournalData,
  loadSharedTripByShareId,
  savePlace,
  saveTrip,
} from './services/storageService';
import { LightboxState, MediaItem, NavSection, PlaceCollection, TripMemory } from './types/memory';
import { AmbientParticles } from './components/AmbientParticles';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { MemoriesGallery } from './components/MemoriesGallery';
import { PlacesExperience } from './components/PlacesExperience';
import { TripDetailView } from './components/TripDetailView';
import { MemoryComposer } from './components/MemoryComposer';
import { PhotoLightbox } from './components/PhotoLightbox';
import { AuthModal } from './components/AuthModal';
import { LoadingSanctuary } from './components/LoadingSanctuary';
import { removeAllVoiceNotesForTrip } from './utils/journalExtras';

export function App() {
  const prefersReducedMotion = usePrefersReducedMotion();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [loading, setLoading] = useState(true);
  const [places, setPlaces] = useState<PlaceCollection[]>(DEFAULT_PLACES);
  const [trips, setTrips] = useState<TripMemory[]>([]);

  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const [selectedTrip, setSelectedTrip] = useState<TripMemory | null>(null);
  const [editingTrip, setEditingTrip] = useState<TripMemory | null>(null);
  const [selectedPlaceSlug, setSelectedPlaceSlug] = useState<string | null>(null);
  const [preselectedComposerPlace, setPreselectedComposerPlace] = useState<string | null>(null);
  const [sharedTripView, setSharedTripView] = useState<TripMemory | null>(null);

  const [lightbox, setLightbox] = useState<LightboxState>({
    isOpen: false,
    items: [],
    initialIndex: 0,
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sharedCode = params.get('shared');
    if (sharedCode) {
      loadSharedTripByShareId(sharedCode).then((trip) => {
        if (trip) setSharedTripView(trip);
      });
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true);
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  const defaultTripsSignature = DEFAULT_TRIPS.map((t) => `${t.id}:${t.visitDate}:${t.media.length}`).join(',');

  // Load persisted journal data once auth state is ready (and sync on HMR seed updates)
  const refreshData = useCallback(async () => {
    if (!authReady) return;
    if (isSupabaseConfigured && !user) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const data = await loadJournalData(DEFAULT_PLACES, DEFAULT_TRIPS, user?.id);
      setPlaces(data.places);
      setTrips(data.trips);
    } finally {
      setLoading(false);
    }
  }, [authReady, user, defaultTripsSignature]);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigate = (section: NavSection) => {
    setSelectedTrip(null);
    setEditingTrip(null);
    if (section !== 'places') setSelectedPlaceSlug(null);
    if (section !== 'add') setPreselectedComposerPlace(null);
    setActiveSection(section);
    scrollToTop();
  };

  const handleEnterWorld = () => {
    setSelectedTrip(null);
    setActiveSection('memories');
    scrollToTop();
  };

  const handleSelectTrip = (trip: TripMemory) => {
    setSelectedTrip(trip);
    setActiveSection('memories');
    scrollToTop();
  };

  const handleSaveTrip = async (trip: TripMemory, newPlace?: PlaceCollection) => {
    if (newPlace) {
      const savedPlace = await savePlace(newPlace, user?.id);
      setPlaces((prev) => {
        const exists = prev.some((p) => p.slug === savedPlace.slug);
        return exists ? prev : [...prev, savedPlace];
      });
    }

    const saved = await saveTrip(trip, user?.id);
    setTrips((prev) => {
      const idx = prev.findIndex((t) => t.id === saved.id);
      return idx >= 0 ? prev.map((t, i) => (i === idx ? saved : t)) : [saved, ...prev];
    });

    setEditingTrip(null);
    setPreselectedComposerPlace(null);
    setSelectedTrip(saved);
    setActiveSection('memories');
    scrollToTop();
  };

  const handleDeleteTrip = async (trip: TripMemory) => {
    await deleteTrip(trip, user?.id);
    removeAllVoiceNotesForTrip(trip.id);
    setTrips((prev) => prev.filter((t) => t.id !== trip.id));
    setSelectedTrip(null);
    setActiveSection('memories');
    scrollToTop();
  };

  const handleToggleShare = async (trip: TripMemory) => {
    const updated: TripMemory = {
      ...trip,
      isShared: !trip.isShared,
      shareId: trip.shareId || trip.id.slice(0, 8),
    };
    const saved = await saveTrip(updated, user?.id);
    setTrips((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
    setSelectedTrip(saved);
  };

  const handleCreatePlace = async (place: PlaceCollection) => {
    const saved = await savePlace(place, user?.id);
    setPlaces((prev) => [...prev, saved]);
  };

  const handleOpenLightbox = (
    items: MediaItem[],
    initialIndex: number,
    tripTitle?: string,
    locationName?: string,
    initialAutoPlay = false
  ) => {
    setLightbox({
      isOpen: true,
      items,
      initialIndex,
      tripTitle,
      locationName,
      initialAutoPlay,
    });
  };

  const getPlaceName = (slug: string) =>
    places.find((p) => p.slug === slug)?.name || slug.replace(/-/g, ' ');

  if (sharedTripView) {
    return (
      <div className="film-grain min-h-screen bg-obsidian text-parchment">
        <AmbientParticles disabled={prefersReducedMotion} />
        <TripDetailView
          trip={sharedTripView}
          placeName={getPlaceName(sharedTripView.placeSlug)}
          onBack={() => {
            setSharedTripView(null);
            window.history.replaceState({}, '', window.location.pathname);
          }}
          onEdit={() => {}}
          onDelete={async () => {}}
          onToggleShare={async () => {}}
          onOpenLightbox={handleOpenLightbox}
          readOnlySharedView
        />
        <PhotoLightbox
          isOpen={lightbox.isOpen}
          items={lightbox.items}
          initialIndex={lightbox.initialIndex}
          tripTitle={lightbox.tripTitle}
          locationName={lightbox.locationName}
          initialAutoPlay={lightbox.initialAutoPlay}
          onClose={() => setLightbox((prev) => ({ ...prev, isOpen: false, initialAutoPlay: false }))}
        />
      </div>
    );
  }

  const mustSignIn = isSupabaseConfigured && authReady && !user;

  return (
    <div className="film-grain min-h-screen overflow-x-clip bg-obsidian text-parchment relative">
      {loading && <LoadingSanctuary />}

      {activeSection !== 'home' && <AmbientParticles disabled={prefersReducedMotion} />}

      <Navbar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenAuth={() => setAuthModalOpen(true)}
        isSignedIn={Boolean(user)}
        isSupabaseEnabled={isSupabaseConfigured}
      />

      <main>
        {selectedTrip ? (
          <TripDetailView
            key={`trip-${selectedTrip.id}`}
            trip={selectedTrip}
            placeName={getPlaceName(selectedTrip.placeSlug)}
            userId={user?.id}
            onBack={() => setSelectedTrip(null)}
            onEdit={(trip) => {
              setEditingTrip(trip);
              setSelectedTrip(null);
              setActiveSection('add');
              scrollToTop();
            }}
            onDelete={handleDeleteTrip}
            onToggleShare={handleToggleShare}
            onOpenLightbox={handleOpenLightbox}
          />
        ) : activeSection === 'home' ? (
          <HeroSection
            trips={trips}
            onEnterWorld={handleEnterWorld}
            onSelectTrip={handleSelectTrip}
          />
        ) : activeSection === 'memories' ? (
          <MemoriesGallery
            trips={trips}
            places={places}
            onSelectTrip={handleSelectTrip}
            onAddMemory={() => {
              setEditingTrip(null);
              setActiveSection('add');
              scrollToTop();
            }}
          />
        ) : activeSection === 'places' ? (
          <PlacesExperience
            places={places}
            trips={trips}
            selectedPlaceSlug={selectedPlaceSlug}
            userId={user?.id}
            onSelectPlace={(slug) => {
              setSelectedPlaceSlug(slug);
              scrollToTop();
            }}
            onSelectTrip={handleSelectTrip}
            onOpenLightbox={handleOpenLightbox}
            onAddMemoryForPlace={(slug) => {
              setPreselectedComposerPlace(slug);
              setEditingTrip(null);
              setActiveSection('add');
              scrollToTop();
            }}
            onCreatePlace={handleCreatePlace}
          />
        ) : (
          <MemoryComposer
            places={places}
            initialTrip={editingTrip}
            preselectedPlaceSlug={preselectedComposerPlace}
            userId={user?.id}
            onSaveTrip={handleSaveTrip}
            onCancel={() => {
              if (editingTrip) {
                setSelectedTrip(editingTrip);
                setEditingTrip(null);
                setActiveSection('memories');
              } else {
                setActiveSection('memories');
              }
              scrollToTop();
            }}
          />
        )}
      </main>

      <PhotoLightbox
        isOpen={lightbox.isOpen}
        items={lightbox.items}
        initialIndex={lightbox.initialIndex}
        tripTitle={lightbox.tripTitle}
        locationName={lightbox.locationName}
        initialAutoPlay={lightbox.initialAutoPlay}
        onClose={() => setLightbox((prev) => ({ ...prev, isOpen: false, initialAutoPlay: false }))}
      />

      <AuthModal
        isOpen={authModalOpen || mustSignIn}
        userEmail={user?.email}
        requireAuth={mustSignIn}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
}

export default App;
