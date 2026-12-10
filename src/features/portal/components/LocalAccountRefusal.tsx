import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonVariant, UiEmptyState } from '../../../shared/ui';
import { CustomerStanding } from '../enums/customer-standing.enum';
import type { CustomerStatus } from '../interfaces/customer-status.interface';

/**
 * A local (old application) account opening the public portal is refused (FRS-UDP-UM V1.0 UC-15, FR-LOC-06, AS-APP-03):
 * it reaches only its own application. Linking UAE PASS, then signing in with it, opens the portal (FR-LOC-07).
 */
export function LocalAccountRefusal({ status }: { status: CustomerStatus }) {
  const { t } = useI18n();
  const linked = status.standing === CustomerStanding.LocalLinked;
  return (
    <UiEmptyState
      icon={IconName.Lock}
      title={t('localApp.refused.title')}
      text={t(linked ? 'localApp.refused.linked' : 'localApp.refused.text', { app: status.app ?? '' })}
      action={
        <div className="portal-refusal__actions">
          <UiButton icon={IconName.Link} to={linked ? RoutePath.UaePass : RoutePath.LinkUaePass}>{t(linked ? 'localApp.refused.useUaePass' : 'upgrade.link.button')}</UiButton>
          <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Grid} to={RoutePath.LocalApp}>{t('localApp.refused.back', { app: status.app ?? '' })}</UiButton>
        </div>
      }
    />
  );
}
