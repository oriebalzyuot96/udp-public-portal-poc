import { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';

export const PROVIDER_LABEL: Record<IdentityProvider, TranslationKey> = {
  [IdentityProvider.DgeEntraId]: 'signIn.provider.dge',
  [IdentityProvider.UaePass]: 'signIn.provider.uaePass',
  [IdentityProvider.LocalAccount]: 'signIn.provider.local',
};
