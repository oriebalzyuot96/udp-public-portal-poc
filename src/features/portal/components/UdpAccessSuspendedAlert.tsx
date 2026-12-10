import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { UdpAccessStatus } from '../../../core/data/enums/udp-access-status.enum';
import type { Person } from '../../../core/data/interfaces/person.interface';
import { IconName, UiInlineAlert, UiTag, UiTone } from '../../../shared/ui';

/**
 * FRS-UDP-UM V1.0 UC-17: the customer is signed in with UAE PASS, but the UDP has suspended or ended their access.
 * Every protected operation is refused; the profile, records and history are kept.
 */
export function UdpAccessSuspendedAlert({ person }: { person: Person }) {
  const { t } = useI18n();
  const ended = person.udpAccess === UdpAccessStatus.Ended;
  return (
    <UiInlineAlert tone={UiTone.Danger} icon={IconName.Lock} live>
      <strong>{t(ended ? 'udpAccess.ended.title' : 'udpAccess.suspended.title')}</strong> {t(ended ? 'udpAccess.ended.text' : 'udpAccess.suspended.text')}{' '}
      <UiTag>UC-17</UiTag> <UiTag>UM-FR-069</UiTag> <UiTag>AC-UM-48</UiTag>
    </UiInlineAlert>
  );
}
