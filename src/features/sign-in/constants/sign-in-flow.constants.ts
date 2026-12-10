import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';

/** How long the UAE PASS app request stays open before the sign-in gives up. */
export const APPROVAL_SECONDS = 90;
/** Pause between the steps shown while the person comes back from UAE PASS. */
export const RETURN_STEP_MS = 700;
/** Time to read the phone's "done" screen before the page moves on. */
export const PHONE_DONE_MS = 900;

/**
 * FR-DP-03: what ADAFSA asks UAE PASS to share and why each attribute is needed. Emirates ID or unified number,
 * nationality and account level set the customer type and check citizen-only services (FR-CU-03, FR-CU-04); mobile and
 * e-mail are for notifications (FRS-UDP-UM V1.0 11.2).
 */
export const CONSENT_FIELDS: { label: TranslationKey; purpose: TranslationKey }[] = [
  { label: 'uaePass.consent.name', purpose: 'consent.purpose.name' },
  { label: 'uaePass.consent.idn', purpose: 'consent.purpose.type' },
  { label: 'uaePass.consent.nationality', purpose: 'consent.purpose.type' },
  { label: 'uaePass.consent.mobile', purpose: 'consent.purpose.contact' },
  { label: 'uaePass.consent.email', purpose: 'consent.purpose.contact' },
  { label: 'uaePass.consent.userType', purpose: 'consent.purpose.type' },
];
