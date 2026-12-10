import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';

/** How long the UAE PASS app request stays open before the sign-in gives up. */
export const APPROVAL_SECONDS = 90;
/** Pause between the steps shown while the person comes back from UAE PASS. */
export const RETURN_STEP_MS = 700;
/** Time to read the phone's "done" screen before the page moves on. */
export const PHONE_DONE_MS = 900;

/**
 * FR-DP-03: what ADAFSA asks UAE PASS to share, why each attribute is needed, and which services use it. Only these are
 * requested; a service that needs none of an attribute does not receive it.
 */
export const CONSENT_FIELDS: { label: TranslationKey; purpose: TranslationKey; usedBy: TranslationKey }[] = [
  { label: 'uaePass.consent.name', purpose: 'consent.purpose.name', usedBy: 'consent.used.all' },
  { label: 'uaePass.consent.idn', purpose: 'consent.purpose.idn', usedBy: 'consent.used.records' },
  { label: 'uaePass.consent.nationality', purpose: 'consent.purpose.nationality', usedBy: 'consent.used.permits' },
  { label: 'uaePass.consent.mobile', purpose: 'consent.purpose.mobile', usedBy: 'consent.used.notices' },
  { label: 'uaePass.consent.email', purpose: 'consent.purpose.email', usedBy: 'consent.used.notices' },
  { label: 'uaePass.consent.userType', purpose: 'consent.purpose.userType', usedBy: 'consent.used.level' },
];
