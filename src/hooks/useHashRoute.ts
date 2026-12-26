import { useCallback, useEffect, useState } from 'react';

export interface HashLocation {
  path: string;
  params: URLSearchParams;
}

function parseHash(): HashLocation {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  const normalizedPath = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  return {
    path: normalizedPath,
    params: new URLSearchParams(queryPart),
  };
}

export function useHashRoute() {
  const [location, setLocation] = useState<HashLocation>(parseHash);

  useEffect(() => {
    const onHashChange = () => setLocation(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((path: string, params?: Record<string, string | null | undefined>) => {
    const search = new URLSearchParams();
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v && v.trim()) search.set(k, v);
      }
    }
    const qs = search.toString();
    const target = `#${path}${qs ? `?${qs}` : ''}`;
    if (window.location.hash !== target) {
      window.location.hash = target;
    } else {
      setLocation(parseHash());
    }
  }, []);

  const updateQuery = useCallback((updates: Record<string, string | null | undefined>) => {
    const current = parseHash();
    for (const [k, v] of Object.entries(updates)) {
      if (!v || !v.trim()) current.params.delete(k);
      else current.params.set(k, v);
    }
    const qs = current.params.toString();
    const target = `#${current.path}${qs ? `?${qs}` : ''}`;
    window.history.replaceState(null, '', target);
    setLocation(parseHash());
  }, []);

  return { location, navigate, updateQuery };
}
