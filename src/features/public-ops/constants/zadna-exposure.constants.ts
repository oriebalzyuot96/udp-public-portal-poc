import { ZadnaOperation } from '../enums/zadna-operation.enum';
import type { ZadnaExposureRow } from '../interfaces/zadna-exposure-row.interface';

/** FRS-UDP-UM V1.0 UC-16: ZADNA Rating, operation exposure. Only the first operation is a declared public read. */
export const ZADNA_EXPOSURE: ZadnaExposureRow[] = [
  { operation: ZadnaOperation.ViewLatest, label: 'zadna.op.viewLatest', anonymous: 'zadna.exp.allowed', customer: 'zadna.exp.allowed', owner: 'zadna.exp.allowed' },
  { operation: ZadnaOperation.SubmitInquiry, label: 'zadna.op.inquiry', anonymous: 'zadna.exp.notAllowed', customer: 'zadna.exp.allowedControls', owner: 'zadna.exp.customerPerms' },
  { operation: ZadnaOperation.SubmitFeedback, label: 'zadna.op.feedback', anonymous: 'zadna.exp.notAllowed', customer: 'zadna.exp.allowedControls', owner: 'zadna.exp.customerPerms' },
  { operation: ZadnaOperation.ViewHistory, label: 'zadna.op.history', anonymous: 'zadna.exp.notAllowed', customer: 'zadna.exp.noOwner', owner: 'zadna.exp.ownOnly' },
  { operation: ZadnaOperation.ReviewReceived, label: 'zadna.op.received', anonymous: 'zadna.exp.notAllowed', customer: 'zadna.exp.noOwner', owner: 'zadna.exp.ownOnly' },
];
