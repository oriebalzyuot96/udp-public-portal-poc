import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { IconName, UiButton, UiButtonVariant, UiInlineAlert, UiSection } from '../../../shared/ui';
import { AidLabel } from '../../layout/components/AidLabel';
import { Page } from '../../layout/components/Page';
import { AidKind } from '../../layout/enums/aid-kind.enum';
import { CustomerStanding } from '../enums/customer-standing.enum';
import { useVisibleRecords } from '../hooks/use-visible-records.hook';
import { customerStatus } from '../utils/customer-status.util';
import { PortalIdentityCard } from './PortalIdentityCard';
import { PortalRecords } from './PortalRecords';
import '../styles/portal.scss';

/**
 * Where a local (old application) account lands after sign-in: a stand-in for its own application
 * (FRS-UDP-UM V1.0 UC-15, UM-FR-031, UM-FR-064; SRS-SS-IAMAUTH FR-LOC-06). It reaches that application and its own records; acting for an establishment and SOP2/SOP3 actions need UAE PASS.
 */
export function LocalAppPage() {
  const { t } = useI18n();
  const { person } = useSession();
  const status = customerStatus(person);
  const records = useVisibleRecords(person, null);
  if (!person || !status) return null;
  const app = status.app ?? '';
  const linked = status.standing === CustomerStanding.LocalLinked;

  return (
    <Page title={t('localApp.title', { app })} lead={t('localApp.lead', { app })} source="FRS-UDP-UM V1.0 UC-15 · UM-FR-031 · UM-FR-064 · FR-LOC-06 · AS-APP-03" help={<p>{t('localApp.help', { app })}</p>}>
      <AidLabel kind={AidKind.Simulation} />
      <PortalIdentityCard person={person} status={status} actingAs={t('portal.self')} />

      <UiSection title={t('localApp.records')} icon={IconName.Layers} lead={t('localApp.recordsLead', { app })}>
        <PortalRecords items={records} caption={t('localApp.records')} />
      </UiSection>

      <UiSection title={t('localApp.portal.title')} icon={IconName.Building}>
        <UiInlineAlert icon={IconName.Lock}>{t(linked ? 'localApp.notice.linked' : 'localApp.portal.text', { app })}</UiInlineAlert>
        <div className="portal-refusal__actions">
          <UiButton icon={IconName.Link} to={linked ? RoutePath.UaePass : RoutePath.LinkUaePass}>{t(linked ? 'localApp.refused.useUaePass' : 'upgrade.link.button')}</UiButton>
          <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Building} to={RoutePath.Portal}>{t('localApp.portal.open')}</UiButton>
        </div>
      </UiSection>
    </Page>
  );
}
