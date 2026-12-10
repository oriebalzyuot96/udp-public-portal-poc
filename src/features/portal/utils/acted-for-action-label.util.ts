import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';

/** A plain label for an action done on the customer’s behalf; the technical identifier is never shown (FRS-UDP-UM V1.0 ch. 12). */
export function actedForActionLabel(subject: string): TranslationKey {
  if (subject.endsWith(':submit')) return 'myData.onBehalf.action.submit';
  if (subject.endsWith(':read')) return 'myData.onBehalf.action.read';
  return 'myData.onBehalf.action.other';
}
