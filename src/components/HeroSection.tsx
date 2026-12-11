import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { TripMemory } from '../types/memory';
import { usePrefersReducedMotion } from '../hooks/useMotion';
import { getHeroPinnedPhotos } from '../utils/journalExtras';
import { HeroWorld3D } from './HeroWorld3D';

interface HeroSectionProps {
  trips: TripMemory[];
  onEnterWorld: () => void;
  onSelectTrip: (trip: TripMemory) => void;
}

export function HeroSection({ trips, onEnterWorld, onSelectTrip }: HeroSectionProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [isEntering, setIsEntering] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [pinRevision, setPinRevision] = useState(0);
  const mobileStageRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onPinsUpdated = () => setPinRevision((n) => n + 1);
    window.addEventListener('myworld-pins-updated', onPinsUpdated);
    return () => window.removeEventListener('myworld-pins-updated', onPinsUpdated);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion) return;
    const handleMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 18;
      const ny = (e.clientY / window.innerHeight - 0.5) * 12;
      setMouseOffset({ x: nx, y: ny });
    };
    window.addEventListener('mousemove', handleMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMove);
  }, [prefersReducedMotion]);

  const handleEnter = () => {
    if (isEntering) return;
    setIsEntering(true);
    window.setTimeout(() => {
      onEnterWorld();
    }, 680);
  };

  const heroFrames = useMemo(() => {
    const seen = new Set<string>();
    const frames: { id: string; imageUrl: string; title: string }[] = [];
    const isCanvasSupported = (url: string) => !/\.(heic|heif)(\?.*)?$/i.test(url);

    // Prioritize photographs pinned to the 3D Hero globe
    for (const pinned of getHeroPinnedPhotos()) {
      if (pinned.url && isCanvasSupported(pinned.url) && !seen.has(pinned.url)) {
        seen.add(pinned.url);
        frames.push({ id: `pin-${pinned.url}`, imageUrl: pinned.url, title: pinned.title });
      }
    }

    for (const t of trips) {
      if (t.coverImage && isCanvasSupported(t.coverImage) && !seen.has(t.coverImage)) {
        seen.add(t.coverImage);
        frames.push({ id: t.id, imageUrl: t.coverImage, title: t.destinationName });
      }
      for (const m of t.media) {
        if (m.type === 'photo' && m.url && isCanvasSupported(m.url) && !seen.has(m.url)) {
          seen.add(m.url);
          frames.push({ id: m.id, imageUrl: m.url, title: m.caption || t.destinationName });
        }
      }
    }
    return frames.slice(0, 6);
  }, [trips, pinRevision]);

  const featuredMemory = trips[0];

  return (
    <section className="relative min-h-[100svh] w-full overflow-hidden bg-obsidian flex items-center">
      {/* User's mountain expedition photograph framed in the center-middle with subtle parallax */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 transition-all duration-700 ease-out"
        style={{
          transform: isEntering
            ? 'scale(1.14)'
            : `scale(1.04) translate3d(${-mouseOffset.x * 0.65}px, ${-mouseOffset.y * 0.65}px, 0)`,
          opacity: isEntering ? 0.18 : 0.78,
        }}
      >
        <img
          src="/hero-bg.jpg"
          alt="Mountain journey backdrop"
          className="h-full w-full object-cover object-[50%_76%] filter contrast-105 saturate-105"
        />
      </div>

      {/* Balanced editorial vignette keeping left copy crisp and middle subject vivid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-gradient-to-r from-obsidian/85 via-obsidian/35 to-obsidian/20"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 z-0 bg-gradient-to-t from-obsidian/85 via-obsidian/25 to-obsidian/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 h-[520px] w-[520px] rounded-full bg-amberGlow/10 blur-[130px]"
      />

      {/* Interactive 3D Globe, Orbiting Photo Planes & Golden Particles */}
      <HeroWorld3D
        frames={heroFrames}
        isEntering={isEntering}
        reducedMotion={prefersReducedMotion}
        mobileStageRef={mobileStageRef}
      />

      {/* Foreground Editorial Content — tightly paired below the 3D globe stage on mobile */}
      <div
        className="relative z-10 mx-auto w-full max-w-2xl lg:max-w-7xl px-5 sm:px-10 lg:px-14 pt-[72px] pb-[92px] sm:pt-24 sm:pb-28 lg:pt-24 lg:pb-16 transition-all duration-700 ease-out"
        style={{
          opacity: isEntering ? 0 : 1,
          transform: isEntering ? 'translateY(-18px) scale(1.03)' : 'translateY(0) scale(1)',
        }}
      >
        {/* Dedicated mobile/tablet stage box framing the 3D world right above the headline */}
        <div
          ref={mobileStageRef}
          aria-hidden="true"
          className="lg:hidden mx-auto mb-2 sm:mb-2 h-[350px] sm:h-[224px] w-full max-w-[360px]"
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
          <div className="lg:col-span-7 min-w-0 space-y-3.5 sm:space-y-7">
            <div
              className="animate-fade-up inline-flex max-w-full items-center gap-2 rounded-full border border-parchment/15 bg-midnight/70 px-3 sm:px-4 py-1.5 backdrop-blur-md"
              style={{ animationDelay: '0.08s' }}
            >
              <Sparkles className="h-3.5 w-3.5 text-amberGlow shrink-0" />
              <span className="truncate text-[10px] sm:text-[11px] uppercase tracking-[0.14em] sm:tracking-[0.26em] text-sand">
                Personal Travel Archive · My World
              </span>
            </div>

            <h1
              className="animate-fade-up font-serif text-[2.5rem] sm:text-6xl lg:text-[4.6rem] xl:text-[5.2rem] font-light leading-[1.03] tracking-tight text-parchment"
              style={{ animationDelay: '0.2s' }}
            >
              Every Journey
              <span className="block italic font-light text-goldSoft/95">Has a Story.</span>
            </h1>

            <p
              className="animate-fade-up max-w-xl text-sm sm:text-lg font-light leading-relaxed text-sand/95"
              style={{ animationDelay: '0.34s' }}
            >
              A little world filled with places I&apos;ve been, moments I&apos;ve lived, and
              memories I&apos;ll keep forever.
            </p>

            <div
              className="animate-fade-up flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-5 pt-1 sm:pt-2"
              style={{ animationDelay: '0.48s' }}
            >
              <button
                type="button"
                onClick={handleEnter}
                className="group relative inline-flex items-center justify-center gap-3.5 overflow-hidden rounded-full border border-amberGlow/50 bg-gradient-to-r from-amberGlow/25 via-amberGlow/15 to-midnight/90 px-7 sm:px-8 py-4 min-h-[52px] text-xs sm:text-sm font-medium uppercase tracking-[0.24em] text-parchment shadow-glow backdrop-blur-xl transition-all duration-500 hover:border-amberGlow hover:bg-amberGlow/25 hover:scale-[1.02] active:scale-[0.98]"
              >
                <span>ENTER MY WORLD</span>
                <ArrowRight className="h-4 w-4 text-amberGlow transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              {featuredMemory && (
                <button
                  type="button"
                  onClick={() => onSelectTrip(featuredMemory)}
                  className="py-1.5 text-center sm:text-left text-xs uppercase tracking-[0.2em] text-sand/85 transition-colors hover:text-amberGlow"
                >
                  Latest: {featuredMemory.destinationName}
                </button>
              )}
            </div>
          </div>

          <div
            className="animate-fade-up hidden lg:flex lg:col-span-5 flex-col items-end gap-5"
            style={{ animationDelay: '0.54s' }}
          >
            <div className="glass-surface w-full sm:max-w-sm rounded-2xl p-6 sm:p-7">
              <p className="font-serif text-xl sm:text-2xl italic font-light leading-snug text-parchment/95">
                &ldquo;Not all those who wander are lost—some are simply collecting light to
                remember.&rdquo;
              </p>
              <div className="mt-4 flex items-center justify-between text-[11px] uppercase tracking-[0.22em] text-amberGlow/85">
                <span>Private Memory Sanctuary</span>
                <span className="h-px w-10 bg-amberGlow/40" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
