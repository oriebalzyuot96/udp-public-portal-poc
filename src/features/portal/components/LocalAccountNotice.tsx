import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonVariant, UiInlineAlert } from '../../../shared/ui';
import { CustomerStanding } from '../enums/customer-standing.enum';
import type { CustomerStatus } from '../interfaces/customer-status.interface';

/**
 * SRS-SS-IAMAUTH 5.14 (FR-LOC-06): a local (existing application) account reaches its applications and its own records. It
 * does not act for an establishment nor perform an action that needs SOP2 or SOP3; both answer upgrade_required, and the
 * remedy is linking UAE PASS. After linking, both sign-in methods work and the level follows the method used.
 */
export function LocalAccountNotice({ status, area }: { status: CustomerStatus; area: 'records' | 'representatives' }) {
  const { t } = useI18n();
  const linked = status.standing === CustomerStanding.LocalLinked;
  const app = status.app ?? '';
  const key = area === 'records' ? (linked ? 'localApp.notice.linked' : 'localApp.notice.text') : linked ? 'localApp.reps.linked' : 'localApp.reps.text';
  return (
    <UiInlineAlert icon={IconName.Lock}>
      <p>{t(key, { app })}</p>
      <div className="portal-refusal__actions">
        <UiButton icon={IconName.Link} to={linked ? RoutePath.UaePass : RoutePath.LinkUaePass}>{t(linked ? 'localApp.refused.useUaePass' : 'upgrade.link.button')}</UiButton>
        <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Grid} to={RoutePath.LocalApp}>{t('localApp.refused.back', { app })}</UiButton>
      </div>
    </UiInlineAlert>
  );
}
