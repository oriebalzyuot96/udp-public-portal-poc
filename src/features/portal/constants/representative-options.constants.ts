import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';
import { NominationStatus } from '../enums/nomination-status.enum';
import { UiTone } from '../../../shared/ui';

/** The services a nomination may be limited to (business tasks of the establishment portal), '' meaning all of them. */
export const REPRESENTATIVE_SERVICES: { value: string; label: TranslationKey }[] = [
  { value: '', label: 'reps.service.all' },
  { value: 'lic.submit-permit', label: 'reps.service.permits' },
  { value: 'ah.view-farm', label: 'reps.service.viewFarm' },
  { value: 'ah.manage-farm', label: 'reps.service.manageFarm' },
];

/**
 * Sample: the tasks the signatory’s own authority covers, as validated from the company records. A nomination beyond
 * them is not activated (FRS-UDP-UM V1.0 AC-UM-50).
 */
export const SIGNATORY_VALIDATED_SCOPE: string[] = ['lic.submit-permit', 'ah.view-farm'];

/** How long a nomination lasts. */
export const REPRESENTATIVE_DAYS: number[] = [7, 30, 90, 365];

export const NOMINATION_STATUS_LABEL: Record<NominationStatus, { label: TranslationKey; tone: UiTone }> = {
  [NominationStatus.Pending]: { label: 'reps.status.pending', tone: UiTone.Warning },
  [NominationStatus.Active]: { label: 'reps.status.active', tone: UiTone.Success },
  [NominationStatus.NotActivated]: { label: 'reps.status.notActivated', tone: UiTone.Danger },
  [NominationStatus.Revoked]: { label: 'reps.status.revoked', tone: UiTone.Neutral },
  [NominationStatus.Expired]: { label: 'reps.status.expired', tone: UiTone.Neutral },
};
