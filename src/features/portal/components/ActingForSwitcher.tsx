import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { UiDropdown, UiTone, useToast } from '../../../shared/ui';
import { CustomerStanding } from '../enums/customer-standing.enum';
import { useLinkedEstablishments } from '../hooks/use-linked-establishments.hook';
import { customerStatus } from '../utils/customer-status.util';
import '../styles/portal.scss';
import { udpAccessBlocked } from '../utils/udp-access-blocked.util';

const INDIVIDUAL = 'individual';

/**
 * In the top bar, for a verified customer linked to an establishment: switch establishment or go back to
 * the individual context without signing in again (FR-EST-02, SRS-SS-IAMAUTH 4.5 step 5).
 */
export function ActingForSwitcher() {
  const { t, local } = useI18n();
  const { person, actingFor, setActingFor } = useSession();
  const { notify } = useToast();
  const linked = useLinkedEstablishments(person);
  const status = customerStatus(person);
  // FRS-UDP-UM V1.0 UC-17: no acting for a company while the UDP access is suspended.
  if (!person || udpAccessBlocked(person) || status?.standing !== CustomerStanding.Verified || linked.length === 0) return null;

  const change = (value: string): void => {
    const next = value === INDIVIDUAL ? null : value;
    if (next === actingFor) return;
    setActingFor(next);
    const chosen = linked.find((l) => l.establishment.id === next);
    notify(chosen ? t('establishment.switched', { name: local(chosen.establishment.name) }) : t('establishment.switchedIndividual'), UiTone.Success);
  };

  return (
    <div className="acting-switcher">
      <UiDropdown
        label={t('establishment.switcher')}
        showLabel={false}
        value={actingFor ?? INDIVIDUAL}
        onChange={change}
        options={[
          { value: INDIVIDUAL, label: t('establishment.individual') },
          ...linked.map((l) => ({ value: l.establishment.id, label: `${local(l.establishment.name)} · ${local(l.delegation.capacity)}` })),
        ]}
      />
    </div>
  );
}
