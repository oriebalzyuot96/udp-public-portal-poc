import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { licenceKey } from '../../../core/data/utils/licence-label.util';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { AREA_HOME } from '../../../core/routes/constants/routes.constants';
import { RouteArea } from '../../../core/routes/enums/route-area.enum';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { IconName, UiButton, UiChoiceCards, UiEmptyState, UiIcon, UiInlineAlert, UiTone, useToast } from '../../../shared/ui';
import { Page } from '../../layout/components/Page';
import { PageWidth } from '../../layout/enums/page-width.enum';
import { CustomerStanding } from '../enums/customer-standing.enum';
import { useLinkedEstablishments } from '../hooks/use-linked-establishments.hook';
import { customerStatus } from '../utils/customer-status.util';
import '../styles/portal.scss';
import { udpAccessBlocked } from '../utils/udp-access-blocked.util';
import { UdpAccessSuspendedAlert } from './UdpAccessSuspendedAlert';

const INDIVIDUAL = 'individual';

/**
 * After sign-in, a verified customer linked to establishments chooses who to act for: one establishment
 * (with their role in it) or themself (SRS-SS-IAMAUTH 4.5 steps 1-2, FR-EST-01/02, FRS UC-03). The choice can
 * be changed later from the top bar without signing in again.
 */
export function ChooseEstablishmentPage() {
  const { t, local, formatDate } = useI18n();
  const { sel } = useAccessStore();
  const { person, actingFor, setActingFor } = useSession();
  const { notify } = useToast();
  const navigate = useNavigate();
  const linked = useLinkedEstablishments(person);
  const status = customerStatus(person);
  const [choice, setChoice] = useState<string>(actingFor ?? INDIVIDUAL);

  if (!person) return null;
  const verified = status?.standing === CustomerStanding.Verified;

  const go = (): void => {
    const next = choice === INDIVIDUAL ? null : choice;
    setActingFor(next);
    const chosen = linked.find((l) => l.establishment.id === next);
    notify(chosen ? t('establishment.switched', { name: local(chosen.establishment.name) }) : t('establishment.switchedIndividual'), UiTone.Success);
    navigate(AREA_HOME[RouteArea.Portal]);
  };

  return (
    <Page title={t('establishment.title')} lead={t('establishment.lead')} source="SRS-SS-IAMAUTH 4.5 · FR-EST-01, FR-EST-02" width={PageWidth.Narrow}>
      {udpAccessBlocked(person) ? (
        <UdpAccessSuspendedAlert person={person} />
      ) : !verified ? (
        <UiInlineAlert tone={UiTone.Warning}>{t('establishment.notVerified')}</UiInlineAlert>
      ) : linked.length === 0 ? (
        <UiEmptyState icon={IconName.Building} text={t('establishment.none')} />
      ) : (
        <div className="choose-est">
          <UiChoiceCards<string>
            label={t('establishment.title')}
            columns={2}
            value={choice}
            onChange={setChoice}
            options={[
              { value: INDIVIDUAL, label: t('establishment.individual'), hint: t('establishment.individualHint'), art: <UiIcon name={IconName.User} /> },
              ...linked.map((l) => ({
                value: l.establishment.id,
                label: local(l.establishment.name),
                hint: `${t('establishment.roleIn', { role: local(l.delegation.capacity), licence: l.establishment.licence })} · ${t(licenceKey(l.establishment, sel.today), { date: formatDate(l.establishment.licenceValidUntil) })}`,
                art: <UiIcon name={IconName.Building} />,
              })),
            ]}
          />
          <p className="choose-est__note">{t('establishment.note')}</p>
          <div className="choose-est__actions">
            <UiButton icon={IconName.ArrowEnd} onClick={go}>{t('establishment.continue')}</UiButton>
          </div>
        </div>
      )}
      {(!verified || linked.length === 0) && (
        <div className="choose-est__actions">
          <UiButton to={AREA_HOME[RouteArea.Portal]}>{t('establishment.toPortal')}</UiButton>
        </div>
      )}
    </Page>
  );
}
