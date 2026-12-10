import type { ZadnaRating } from '../interfaces/zadna-rating.interface';

/** Sample: published latest results only. No owner, inspector, history, inquiry or feedback is held here. */
export const ZADNA_RATINGS: ZadnaRating[] = [
  { id: 'zr-01', name: { en: 'Al Bustan Restaurant', ar: 'مطعم البستان' }, grade: 'A', publishedAt: '2026-11-18' },
  { id: 'zr-02', name: { en: 'Corniche Grill', ar: 'مشويات الكورنيش' }, grade: 'B', publishedAt: '2026-10-02' },
  { id: 'zr-03', name: { en: 'Oasis Bakery', ar: 'مخبز الواحة' }, grade: 'A', publishedAt: '2026-11-30' },
  { id: 'zr-04', name: { en: 'Dhafra Cafeteria', ar: 'كافتيريا الظفرة' }, grade: 'C', publishedAt: '2026-09-21' },
];
