import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { useResolvedMedia } from '../hooks/useResolvedMedia';

interface ResolvedImageProps {
  src: string;
  alt: string;
  className?: string;
  loading?: 'lazy' | 'eager';
}

export function ResolvedImage({ src, alt, className = '', loading = 'lazy' }: ResolvedImageProps) {
  const resolved = useResolvedMedia(src);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setLoaded(false);
    setFailed(false);
  }, [resolved]);

  if (!resolved) {
    return (
      <div
        className={`animate-pulse bg-gradient-to-br from-midnight via-abyss to-obsidian ${className}`}
      />
    );
  }

  if (failed) {
    const isHeic = /\.(heic|heif)(\?.*)?$/i.test(resolved);
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-midnight via-abyss to-obsidian p-6 text-center ${className}`}
      >
        <ImageOff className="h-7 w-7 text-amberGlow/75" />
        <p className="mt-3 font-serif text-lg font-light text-parchment">{alt}</p>
        <p className="mt-1 max-w-xs text-[11px] font-light text-sand/75">
          {isHeic
            ? 'HEIF/HEIC format is not supported by this browser. Upload a JPG or PNG copy via Edit.'
            : 'Photograph unavailable.'}
        </p>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      loading={loading}
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`transition-opacity duration-700 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
    />
  );
}

interface ResolvedVideoProps {
  src: string;
  className?: string;
  controls?: boolean;
  poster?: string;
}

export function ResolvedVideo({
  src,
  className = '',
  controls = true,
  poster,
}: ResolvedVideoProps) {
  const resolved = useResolvedMedia(src);

  if (!resolved) {
    return (
      <div
        className={`flex items-center justify-center bg-midnight/80 text-xs uppercase tracking-[0.2em] text-sand/60 ${className}`}
      >
        Preparing video…
      </div>
    );
  }

  const videoSrc = !poster && !resolved.includes('#') ? `${resolved}#t=0.1` : resolved;

  return (
    <video
      src={videoSrc}
      poster={poster}
      controls={controls}
      playsInline
      preload="metadata"
      className={className}
    />
  );
}
