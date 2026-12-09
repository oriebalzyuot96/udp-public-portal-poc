import { AuditMode } from '../../../core/data/enums/audit-mode.enum';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';

/** How the actor acted, in words (AS-AUD-05). */
export const AUDIT_MODE_LABEL: Record<AuditMode, TranslationKey> = {
  [AuditMode.Self]: 'audit.mode.self',
  [AuditMode.ActingFor]: 'audit.mode.actingFor',
  [AuditMode.Assisted]: 'audit.mode.assisted',
  [AuditMode.Emergency]: 'audit.mode.emergency',
};
