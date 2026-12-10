import { CustomerType } from '../../../core/data/enums/customer-type.enum';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';

/** The customer type shown to the customer: citizen, resident or visitor (FR-CU-03). */
export const CUSTOMER_TYPE_LABEL: Record<CustomerType, TranslationKey> = {
  [CustomerType.Citizen]: 'publicType.citizen',
  [CustomerType.Resident]: 'publicType.resident',
  [CustomerType.Visitor]: 'publicType.visitor',
};
