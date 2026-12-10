import type { LocalText } from '../../../core/i18n/interfaces/local-text.interface';

/** The published part of a ZADNA Rating evaluation: the only data a public read returns (FRS-UDP-UM V1.0 UM-FR-060). */
export interface ZadnaRating {
  id: string;
  name: LocalText;
  area: LocalText;
  /** The latest published grade, as shown on the window sticker. */
  grade: string;
  publishedAt: string;
}
