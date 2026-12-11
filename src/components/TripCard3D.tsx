import { useRef, useState } from 'react';
import { Film } from 'lucide-react';
import { TripMemory } from '../types/memory';
import { useInView } from '../hooks/useMotion';
import { ResolvedImage } from './ResolvedMedia';

interface TripCard3DProps {
  trip: TripMemory;
  index: number;
  featured?: boolean;
  onSelect: (trip: TripMemory) => void;
}

export function TripCard3D({ trip, index, featured = false, onSelect }: TripCard3DProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const { ref: revealRef, inView } = useInView(0.1);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      !window.matchMedia('(pointer: fine)').matches
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - py) * 7,
      rotateY: (px - 0.5) * 9,
      glowX: px * 100,
      glowY: py * 100,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, glowX: 50, glowY: 50 });
  };

  const hasVideos = trip.media.some((m) => m.type === 'video');

  return (
    <article
      ref={revealRef}
      className={`animate-fade-up transition-all duration-700 ease-out ${
        featured ? 'md:col-span-2' : ''
      }`}
      style={{
        perspective: 1100,
        opacity: inView ? 1 : 0.98,
        transform: inView ? 'translateY(0)' : 'translateY(12px)',
        animationDelay: `${Math.min(index * 75, 320)}ms`,
      }}
    >
      <div
        ref={cardRef}
        role="button"
        tabIndex={0}
        onClick={() => onSelect(trip)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect(trip);
          }
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{
          transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
          transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className={`group relative cursor-pointer overflow-hidden rounded-[22px] sm:rounded-[26px] border border-parchment/10 bg-midnight/70 shadow-glass transition-all duration-500 hover:border-amberGlow/40 active:scale-[0.99] ${
          featured ? 'h-[400px] sm:h-[520px]' : 'h-[370px] sm:h-[470px]'
        }`}
      >
        {/* Full-bleed destination photograph with smooth zoom */}
        <div className="absolute inset-0 overflow-hidden">
          <ResolvedImage
            src={trip.coverImage}
            alt={trip.destinationName}
            className="h-full w-full object-cover transition-transform duration-[1100ms] ease-out group-hover:scale-[1.07]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/40 to-transparent opacity-90 transition-opacity duration-500 group-hover:opacity-80" />
        </div>

        {/* Interactive pointer golden sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100"
          style={{
            background: `radial-gradient(520px circle at ${tilt.glowX}% ${tilt.glowY}%, rgba(214, 174, 104, 0.14), transparent 60%)`,
          }}
        />

        {/* Top subtle date & film indicator */}
        <div className="relative z-10 flex items-center justify-between p-6 sm:p-8">
          <span className="rounded-full border border-parchment/15 bg-obsidian/55 px-3.5 py-1 text-[11px] uppercase tracking-[0.2em] text-parchment/90 backdrop-blur-md">
            {trip.dateDisplay}
          </span>
          {hasVideos && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amberGlow/30 bg-obsidian/55 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-amberGlow backdrop-blur-md">
              <Film className="h-3 w-3" />
              Film
            </span>
          )}
        </div>

        {/* Bottom editorial story */}
        <div className="absolute inset-x-0 bottom-0 z-10 p-6 sm:p-8">
          <p className="text-[11px] uppercase tracking-[0.24em] text-amberGlow/90">
            {trip.destinationName}
          </p>
          <h3 className="mt-2 font-serif text-3xl sm:text-4xl font-light leading-tight text-parchment transition-transform duration-500 group-hover:translate-x-1">
            {trip.tripName}
          </h3>
          <p className="mt-3 line-clamp-2 max-w-xl text-sm font-light leading-relaxed text-sand/90">
            {trip.shortMemory}
          </p>

          <div className="mt-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-parchment/75 transition-colors group-hover:text-amberGlow">
            <span>Open Memory</span>
            <span className="h-px w-8 bg-current transition-all duration-500 group-hover:w-14" />
          </div>
        </div>
      </div>
    </article>
  );
}
