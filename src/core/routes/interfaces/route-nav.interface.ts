import type { TranslationKey } from '../../i18n/types/translation-key.type';
import type { IconName } from '../../../shared/ui';

export interface RouteNav {
  label: TranslationKey;
  icon: IconName;
  /** Match the path exactly, so /portal is not active on /portal/my-data. */
  end?: boolean;
}
