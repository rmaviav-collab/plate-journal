import { useEffect, useState } from 'react';

type SearchModule = typeof import('../../lib/search') & typeof import('../../lib/quantity');

let cache: Promise<SearchModule> | null = null;
/** The food database is loaded separately, so the first screen appears faster. */
function loadSearch(): Promise<SearchModule> {
  cache ??= Promise.all([import('../../lib/search'), import('../../lib/quantity')]).then(
    ([s, q]) => ({ ...s, ...q }),
  );
  return cache;
}

export function useFoodSearch(): SearchModule | null {
  const [mod, setMod] = useState<SearchModule | null>(null);
  useEffect(() => {
    let alive = true;
    loadSearch().then((m) => alive && setMod(m));
    return () => {
      alive = false;
    };
  }, []);
  return mod;
}
