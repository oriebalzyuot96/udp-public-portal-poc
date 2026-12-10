import { useLayoutEffect, useRef, useState, type RefObject } from 'react';

/**
 * Tells whether a table's columns fit the space it has. `wrap` is the box the table lives in and `region` the
 * scrolling box around the table (absent while cards are shown). When the table is wider than its box the
 * width it needed is remembered, so the table comes back once the box is that wide again.
 * `layoutKey` changes when the columns change, which makes the table measure itself again.
 */
export function useTableFit(layoutKey: string): { wrap: RefObject<HTMLDivElement | null>; region: RefObject<HTMLDivElement | null>; tooWide: boolean } {
  const wrap = useRef<HTMLDivElement | null>(null);
  const region = useRef<HTMLDivElement | null>(null);
  const needed = useRef(0);
  const [tooWide, setTooWide] = useState(false);

  // New columns: try the table again.
  useLayoutEffect(() => {
    needed.current = 0;
    setTooWide(false);
  }, [layoutKey]);

  useLayoutEffect(() => {
    const box = wrap.current;
    if (!box) return undefined;
    const measure = (): void => {
      const table = region.current;
      if (table) {
        if (table.scrollWidth > table.clientWidth + 1) {
          needed.current = table.scrollWidth;
          setTooWide(true);
        }
      } else if (needed.current > 0 && box.clientWidth >= needed.current) {
        setTooWide(false);
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  });

  return { wrap, region, tooWide };
}
