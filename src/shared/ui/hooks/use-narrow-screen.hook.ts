import { useEffect, useState } from 'react';

/** Below this width a table cannot show its columns without scrolling sideways, so rows are shown as cards. */
const NARROW_QUERY = '(max-width: 47.99em)';

/** True while the viewport is phone-sized; follows rotation and window resizing. */
export function useNarrowScreen(): boolean {
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia(NARROW_QUERY).matches);
  useEffect(() => {
    const query = window.matchMedia(NARROW_QUERY);
    const update = (): void => setNarrow(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return narrow;
}
