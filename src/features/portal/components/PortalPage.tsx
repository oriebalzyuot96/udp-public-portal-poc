import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { Page } from '../../layout/components/Page';
import { IconName, UiButton, UiButtonVariant, UiEmptyState, UiInlineAlert, UiSection, UiTone } from '../../../shared/ui';
import { SignInChannel } from '../../sign-in/enums/sign-in-channel.enum';
import { signInMemory } from '../../sign-in/services/sign-in-memory.service';
import { CustomerStanding } from '../enums/customer-standing.enum';
import { useLinkedEstablishments } from '../hooks/use-linked-establishments.hook';
import { customerStatus } from '../utils/customer-status.util';
import { useVisibleRecords } from '../hooks/use-visible-records.hook';
import { LocalAccountNotice } from './LocalAccountNotice';
import { PortalIdentityCard } from './PortalIdentityCard';
import { PortalRecords } from './PortalRecords';
import { PortalServices } from './PortalServices';
import { PublicAccessSummary } from './PublicAccessSummary';
import '../styles/portal.scss';
import { udpAccessBlocked } from '../utils/udp-access-blocked.util';
import { UdpAccessSuspendedAlert } from './UdpAccessSuspendedAlert';

/** The customer portal: act for yourself or a delegated establishment and see only what you own. */
export function PortalPage() {
  const { t, local } = useI18n();
  const { person, actingFor } = useSession();
  const { sel } = useAccessStore();

  const linked = useLinkedEstablishments(person);
  const status = customerStatus(person);
  const visible = useVisibleRecords(person, actingFor);
  const ownRecords = useVisibleRecords(person, null);

  if (!person) return null;
  // SRS-SS-IAMAUTH 5.14 (FR-LOC-06), FRS-UDP-UM V1.0 UC-15: an existing application account sees its own records, with the
  // rights it had and no wider; acting for an establishment and SOP2/SOP3 actions need UAE PASS.
  if (status && (status.standing === CustomerStanding.Local || status.standing === CustomerStanding.LocalLinked)) {
    return (
      <Page title={t('portal.title', { name: local(person.name) })} lead={t('portal.lead')} source="SRS-SS-IAMAUTH 5.14 FR-LOC-06 · FRS-UDP-UM V1.0 UC-15">
        <PortalIdentityCard person={person} status={status} actingAs={t('portal.self')} />
        <LocalAccountNotice status={status} area="records" />
        <PortalServices status={status} establishments={0} />
        <UiSection title={t('portal.records')} icon={IconName.Layers} lead={t('localApp.recordsLead', { app: status.app ?? '' })}>
          <PortalRecords items={ownRecords} caption={t('portal.records')} />
        </UiSection>
      </Page>
    );
  }
  // FRS-UDP-UM V1.0 UC-17: the UAE PASS session is valid, but the UDP access is suspended or ended. Nothing protected runs.
  if (udpAccessBlocked(person)) {
    return (
      <Page title={t('portal.title', { name: local(person.name) })} lead={t('portal.lead')} source="FRS-UDP-UM V1.0 UC-17 · UM-FR-038 · UM-FR-069 · AC-UM-08 · AC-UM-48">
        <UdpAccessSuspendedAlert person={person} />
        {status && <PortalIdentityCard person={person} status={status} actingAs={t('portal.self')} />}
        {status && <PortalServices status={status} establishments={linked.length} />}
        <UiSection title={t('portal.records')} icon={IconName.Layers}>
          <UiEmptyState icon={IconName.Lock} text={t('udpAccess.recordsKept')} />
        </UiSection>
      </Page>
    );
  }
  const establishment = actingFor ? sel.findEstablishment(actingFor) : undefined;
  const current = linked.find((l) => l.establishment.id === actingFor);
  const actingRole = current ? local(current.delegation.capacity) : '';

  return (
    <Page
      title={t('portal.title', { name: local(person.name) })}
      lead={t('portal.lead')}
      source="SRS-SS-AUTHZ 5.4 · steps 3, 6, 9"
      help={status ? <PublicAccessSummary person={person} status={status} inDrawer /> : undefined}
    >
      {status && (
        <PortalIdentityCard
          person={person}
          status={status}
          actingAs={establishment ? `${local(establishment.name)}${actingRole ? ` (${actingRole})` : ''}` : t('portal.self')}
          action={status.standing === CustomerStanding.Verified && linked.length > 0 ? (
            <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Building} to={RoutePath.ChooseEstablishment}>{t('portal.changeContext')}</UiButton>
          ) : undefined}
        />
      )}

      {signInMemory.sessionOf(person.id)?.channel === SignInChannel.Tamm && <UiInlineAlert icon={IconName.Link}>{t('portal.fromTamm')}</UiInlineAlert>}

      {actingFor && !linked.some((l) => l.establishment.id === actingFor) && (
        <UiInlineAlert tone={UiTone.Warning}>{t('portal.delegationEnded')}</UiInlineAlert>
      )}

      {status?.standing === CustomerStanding.Basic && <UiInlineAlert icon={IconName.Info}>{t('portal.basic.text')}</UiInlineAlert>}


      {status && <PortalServices status={status} establishments={linked.length} />}

      <UiSection title={t('portal.records')} icon={IconName.Layers} lead={t('portal.recordsLead')}>
        <PortalRecords items={visible} caption={t('portal.records')} />
      </UiSection>
    </Page>
  );
}
