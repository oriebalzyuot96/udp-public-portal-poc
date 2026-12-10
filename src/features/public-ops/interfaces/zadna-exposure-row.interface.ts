import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';
import type { ZadnaOperation } from '../enums/zadna-operation.enum';

/** One row of the UC-16 exposure table: who may run the operation. */
export interface ZadnaExposureRow {
  operation: ZadnaOperation;
  label: TranslationKey;
  anonymous: TranslationKey;
  customer: TranslationKey;
  owner: TranslationKey;
}
