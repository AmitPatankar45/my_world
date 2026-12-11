import { useEffect, useState } from 'react';
import { resolveMediaUrl } from '../services/storageService';

/**
 * Resolves remote URLs directly or `idb://` references from IndexedDB into playable/displayable ObjectURLs.
 */
export function useResolvedMedia(sourceUrl: string | undefined): string {
  const [resolved, setResolved] = useState<string>(() => {
    if (!sourceUrl) return '';
    return sourceUrl.startsWith('idb://') ? '' : sourceUrl;
  });

  useEffect(() => {
    let active = true;
    if (!sourceUrl) {
      setResolved('');
      return;
    }

    if (!sourceUrl.startsWith('idb://')) {
      setResolved(sourceUrl);
      return;
    }

    resolveMediaUrl(sourceUrl).then((url) => {
      if (active) setResolved(url);
    });

    return () => {
      active = false;
    };
  }, [sourceUrl]);

  return resolved;
}
