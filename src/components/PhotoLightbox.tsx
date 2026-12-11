import { useEffect, useState } from 'react';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ImageOff,
  Pause,
  Play,
  Star,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { MediaItem } from '../types/memory';
import { useResolvedMedia } from '../hooks/useResolvedMedia';
import { isHeroPinned, toggleHeroPin } from '../utils/journalExtras';

interface PhotoLightboxProps {
  isOpen: boolean;
  items: MediaItem[];
  initialIndex: number;
  tripTitle?: string;
  locationName?: string;
  initialAutoPlay?: boolean;
  onClose: () => void;
}

export function PhotoLightbox({
  isOpen,
  items,
  initialIndex,
  tripTitle,
  locationName,
  initialAutoPlay = false,
  onClose,
}: PhotoLightboxProps) {
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);
  const [showMemory, setShowMemory] = useState(true);
  const [playing, setPlaying] = useState(initialAutoPlay);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [, setPinRevision] = useState(0);

  useEffect(() => {
    if (isOpen) {
      setIndex(initialIndex);
      setZoomed(false);
      setPlaying(initialAutoPlay);
      setImgFailed(false);
    } else {
      setPlaying(false);
    }
  }, [isOpen, initialIndex, initialAutoPlay]);

  const photos = items.filter((item) => item.type === 'photo');
  const current = photos[index] || photos[0];
  const resolvedSrc = useResolvedMedia(current?.url);
  const pinnedToGlobe = current ? isHeroPinned(current.url) : false;

  useEffect(() => {
    setImgFailed(false);
  }, [current?.id, resolvedSrc]);

  useEffect(() => {
    if (!isOpen || !playing || photos.length <= 1) return;
    const timer = window.setInterval(() => {
      setZoomed(false);
      setIndex((prev) => (prev + 1) % photos.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isOpen, playing, photos.length]);

  const handleTogglePin = () => {
    if (!current) return;
    toggleHeroPin(current.url, current.caption || locationName || tripTitle || 'Memory');
    setPinRevision((n) => n + 1);
    window.dispatchEvent(new Event('myworld-pins-updated'));
  };

  const goPrev = () => {
    if (photos.length <= 1) return;
    setZoomed(false);
    setIndex((prev) => (prev - 1 + photos.length) % photos.length);
  };

  const goNext = () => {
    if (photos.length <= 1) return;
    setZoomed(false);
    setIndex((prev) => (prev + 1) % photos.length);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft' && photos.length > 1) {
        setZoomed(false);
        setIndex((prev) => (prev - 1 + photos.length) % photos.length);
      }
      if (e.key === 'ArrowRight' && photos.length > 1) {
        setZoomed(false);
        setIndex((prev) => (prev + 1) % photos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, photos.length, onClose]);

  if (!isOpen || !current) return null;

  return (
    <div
      onTouchStart={(e) => setTouchStartX(e.touches[0].clientX)}
      onTouchEnd={(e) => {
        if (touchStartX === null) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        if (dx > 50) goPrev();
        if (dx < -50) goNext();
        setTouchStartX(null);
      }}
      className="animate-fade-up fixed inset-0 z-50 flex flex-col justify-between bg-obsidian/95 backdrop-blur-2xl"
    >
      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between px-5 sm:px-10 py-5">
        <div>
          {locationName && (
            <p className="text-[10px] uppercase tracking-[0.26em] text-amberGlow">
              {locationName}
            </p>
          )}
          {tripTitle && (
            <p className="font-serif text-lg sm:text-xl font-light text-parchment">{tripTitle}</p>
          )}
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          {photos.length > 1 && (
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              title={playing ? 'Pause slideshow' : 'Relive slideshow'}
              className={`flex h-10 items-center gap-2 rounded-full border px-3 sm:px-4 text-[11px] uppercase tracking-[0.18em] transition-colors ${
                playing
                  ? 'border-amberGlow/60 bg-amberGlow/20 text-parchment'
                  : 'border-parchment/15 bg-midnight/70 text-sand hover:text-parchment'
              }`}
            >
              {playing ? (
                <Pause className="h-3.5 w-3.5 text-amberGlow" />
              ) : (
                <Play className="h-3.5 w-3.5 text-amberGlow" />
              )}
              <span className="hidden sm:inline">{playing ? 'Playing' : 'Relive'}</span>
            </button>
          )}

          {!/\.(heic|heif)(\?.*)?$/i.test(current.url) && (
            <button
              type="button"
              onClick={handleTogglePin}
              title={
                pinnedToGlobe
                  ? 'Pinned to 3D Hero Globe — click to unpin'
                  : 'Pin photograph to 3D Hero Globe'
              }
              className={`flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                pinnedToGlobe
                  ? 'border-amberGlow/60 bg-amberGlow/20 text-amberGlow'
                  : 'border-parchment/15 bg-midnight/70 text-sand hover:border-amberGlow/50 hover:text-amberGlow'
              }`}
            >
              <Star className={`h-4 w-4 ${pinnedToGlobe ? 'fill-amberGlow' : ''}`} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            title={zoomed ? 'Reset zoom' : 'Zoom photograph'}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-parchment/15 bg-midnight/70 text-parchment transition-colors hover:border-amberGlow/60 hover:text-amberGlow"
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setShowMemory((m) => !m)}
            title="Toggle associated memory"
            className={`flex h-10 items-center gap-2 rounded-full border px-4 text-[11px] uppercase tracking-[0.18em] transition-colors ${
              showMemory
                ? 'border-amberGlow/50 bg-amberGlow/15 text-parchment'
                : 'border-parchment/15 bg-midnight/70 text-sand hover:text-parchment'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 text-amberGlow" />
            <span className="hidden sm:inline">Memory</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close lightbox"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-parchment/15 bg-midnight/70 text-parchment transition-colors hover:border-amberGlow/60 hover:text-amberGlow"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Photograph Stage */}
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        className="relative flex-1 flex items-center justify-center px-4 sm:px-16 overflow-hidden"
      >
        {photos.length > 1 && (
          <button
            type="button"
            onClick={goPrev}
            aria-label="Previous photograph"
            className="hidden sm:flex absolute left-6 z-20 h-12 w-12 items-center justify-center rounded-full border border-parchment/15 bg-obsidian/70 text-parchment backdrop-blur-md transition-all hover:border-amberGlow/60 hover:text-amberGlow"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <div
          key={current.id}
          onClick={() => setZoomed((z) => !z)}
          className={`relative max-h-[62vh] sm:max-h-[72vh] max-w-[92vw] select-none transition-transform ease-out ${
            zoomed
              ? 'duration-500 scale-[1.45] cursor-zoom-out'
              : playing
              ? 'duration-[4200ms] scale-[1.06] cursor-zoom-in'
              : 'duration-500 scale-100 cursor-zoom-in'
          }`}
        >
          {resolvedSrc && !imgFailed ? (
            <img
              src={resolvedSrc}
              alt={current.caption || 'Travel memory photograph'}
              onError={() => setImgFailed(true)}
              className="max-h-[62vh] sm:max-h-[72vh] max-w-full rounded-xl object-contain shadow-[0_32px_90px_rgba(0,0,0,0.9)]"
            />
          ) : imgFailed ? (
            <div className="glass-surface flex h-72 w-80 sm:w-[420px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <ImageOff className="h-8 w-8 text-amberGlow/80" />
              <p className="mt-4 font-serif text-xl text-parchment">
                {current.caption || 'Photograph unavailable'}
              </p>
              <p className="mt-2 text-xs font-light text-sand/80">
                {/\.(heic|heif)(\?.*)?$/i.test(resolvedSrc || current.url)
                  ? 'This browser cannot natively display HEIF/HEIC images. View in Safari or upload a JPG/PNG version via Edit.'
                  : 'Photograph file could not be loaded from this path. Upload a copy via Edit.'}
              </p>
            </div>
          ) : null}
        </div>

        {photos.length > 1 && (
          <button
            type="button"
            onClick={goNext}
            aria-label="Next photograph"
            className="hidden sm:flex absolute right-6 z-20 h-12 w-12 items-center justify-center rounded-full border border-parchment/15 bg-obsidian/70 text-parchment backdrop-blur-md transition-all hover:border-amberGlow/60 hover:text-amberGlow"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Bottom Caption, Mobile Navigation & Associated Memory Panel */}
      <div
        className="relative z-20 mx-auto w-full max-w-4xl px-4 sm:px-6 pt-2 space-y-2.5"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
      >
        {photos.length > 1 && (
          <div className="flex sm:hidden items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-parchment/15 bg-midnight/80 px-4 text-[11px] uppercase tracking-[0.16em] text-parchment active:scale-95"
            >
              <ChevronLeft className="h-4 w-4 text-amberGlow" />
              Prev
            </button>
            <span className="text-[11px] tracking-[0.18em] text-sand/75">
              {index + 1} / {photos.length}
            </span>
            <button
              type="button"
              onClick={goNext}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-parchment/15 bg-midnight/80 px-4 text-[11px] uppercase tracking-[0.16em] text-parchment active:scale-95"
            >
              Next
              <ChevronRight className="h-4 w-4 text-amberGlow" />
            </button>
          </div>
        )}

        {showMemory && (
          <div className="glass-surface rounded-2xl px-4 sm:px-6 py-3.5 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4">
            <div className="space-y-1">
              <p className="text-sm sm:text-base font-light text-parchment">
                {current.caption || 'Captured moment'}
              </p>
              {current.story && (
                <p className="font-serif text-sm sm:text-base italic text-sand/90">
                  &ldquo;{current.story}&rdquo;
                </p>
              )}
            </div>
            <div className="shrink-0 flex sm:flex-col items-center sm:items-end justify-between gap-2">
              {current.takenAt && (
                <p className="text-[10px] uppercase tracking-[0.2em] text-amberGlow">
                  {current.takenAt}
                </p>
              )}
              <p className="hidden sm:block text-[11px] tracking-[0.18em] text-sand/70">
                {index + 1} / {photos.length}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
