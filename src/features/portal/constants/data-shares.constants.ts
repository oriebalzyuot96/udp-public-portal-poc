import { ShareBasis } from '../enums/share-basis.enum';
import type { DataShare } from '../interfaces/data-share.interface';

/** A sample share so FR-DP-06 can be seen, on a recorded legal basis. The documents name no partner. */
export const DATA_SHARES: DataShare[] = [
  { id: 'SH-2', partner: { en: 'A federal authority (sample)', ar: 'جهة اتحادية (عيّنة)' }, data: { en: 'Vaccination records of your farms', ar: 'سجلات تطعيم مزارعك' }, basis: ShareBasis.LegalBasis, reference: 'LB-AH-03' },
];
