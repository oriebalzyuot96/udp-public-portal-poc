import { AidLabel } from '../../layout/components/AidLabel';
import { AidKind } from '../../layout/enums/aid-kind.enum';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { licenceValid } from '../../../core/data/utils/licence-label.util';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { StoreAction } from '../../../core/data/enums/store-action.enum';
import { AuditKind } from '../../../core/data/enums/audit-kind.enum';
import { AuditMode } from '../../../core/data/enums/audit-mode.enum';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiBadge, UiTable, UiButton, UiButtonVariant, UiSection, UiTone, useToast } from '../../../shared/ui';
import { CustomerStanding } from '../enums/customer-standing.enum';
import { PortalAction } from '../enums/portal-action.enum';
import { PortalPrompt } from '../enums/portal-prompt.enum';
import type { PortalServicesProps } from '../interfaces/portal-services-props.interface';
import type { ServiceRow } from '../interfaces/service-row.interface';
import { PortalPromptDialog } from './PortalPromptDialog';
import { udpAccessBlocked } from '../utils/udp-access-blocked.util';

/** What each standing gets for each sample action: null means the action goes ahead. */
const PROMPT: Record<CustomerStanding, Record<PortalAction, PortalPrompt | null>> = {
  [CustomerStanding.Verified]: { [PortalAction.Submit]: null, [PortalAction.ActForEstablishment]: null },
  [CustomerStanding.Basic]: { [PortalAction.Submit]: PortalPrompt.Upgrade, [PortalAction.ActForEstablishment]: PortalPrompt.Upgrade },
  [CustomerStanding.Local]: { [PortalAction.Submit]: PortalPrompt.NotThisApp, [PortalAction.ActForEstablishment]: PortalPrompt.Link },
  [CustomerStanding.LocalLinked]: { [PortalAction.Submit]: PortalPrompt.UseUaePass, [PortalAction.ActForEstablishment]: PortalPrompt.UseUaePass },
};

/**
 * Two sample services so the prompts can be seen: submitting an application and acting for an
 * establishment. A verified customer goes ahead; the others are told, in plain words, what would allow it.
 */
export function PortalServices({ status, establishments }: PortalServicesProps) {
  const { t } = useI18n();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState<PortalPrompt | null>(null);
  const { person, actingFor } = useSession();
  const { sel, dispatch } = useAccessStore();

  // FR-EST-07 / AS-AUD-05: the entry keeps the person, the establishment acted for and the role used.
  const audit = (): void => {
    if (!person) return;
    const delegation = actingFor ? sel.activeDelegation(person.id, actingFor) : undefined;
    dispatch({
      type: StoreAction.Audit,
      event: {
        at: new Date().toISOString(),
        kind: AuditKind.PortalAction,
        actorId: person.id,
        subject: 'lic:permit:submit',
        detail: 'sample',
        mode: actingFor ? AuditMode.ActingFor : AuditMode.Self,
        actedFor: actingFor ?? undefined,
        roleUsed: delegation?.roleId ?? person.platformRoles[0],
      },
    });
  };

  const run = (action: PortalAction): void => {
    // FRS-UDP-UM V1.0 UC-17 / AC-UM-48: a suspended or ended UDP access refuses the operation, acting for a company included.
    if (person && udpAccessBlocked(person)) {
      dispatch({ type: StoreAction.Audit, event: { at: new Date().toISOString(), kind: AuditKind.UdpAccessRefused, actorId: person.id, subject: action, detail: `udp-access=${person.udpAccess}` } });
      return notify(t('udpAccess.refused'), UiTone.Danger);
    }
    const blocked = PROMPT[status.standing][action];
    if (blocked) return setPrompt(blocked);
    if (action === PortalAction.Submit) {
      // FR-EST-05 / FR-CID-03: a request for an establishment whose licence is no longer valid is refused; reading stays.
      const est = actingFor ? sel.findEstablishment(actingFor) : undefined;
      if (est && !licenceValid(est, sel.today)) return notify(t('msg.customer.licence'), UiTone.Danger);
      audit();
      return notify(t('portal.sample.submitted'), UiTone.Success);
    }
    navigate(RoutePath.ChooseEstablishment);
  };

  const rows: ServiceRow[] = [
    {
      id: 'permit', title: t('portal.sample.permit'), text: t('portal.sample.permitText'),
      action: <UiButton icon={IconName.Send} onClick={() => run(PortalAction.Submit)}>{t('portal.sample.submit')}</UiButton>,
    },
    {
      id: 'establishment', title: t('portal.sample.establishment'),
      text: status.standing === CustomerStanding.Verified ? t('portal.sample.establishmentCount', { count: String(establishments) }) : t('portal.sample.establishmentText'),
      action: <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Building} onClick={() => run(PortalAction.ActForEstablishment)}>{t('portal.sample.actFor')}</UiButton>,
    },
  ];

  return (
    <UiSection title={t('portal.sample.title')} icon={IconName.Send} lead={t('portal.sample.lead')}>
      <AidLabel kind={AidKind.Sample} />
      {/* One table, like the tables of the SRS wireframes (B-05): service, what it needs, what it does, the action. */}
      <UiTable<ServiceRow>
        caption={t('portal.sample.title')}
        rows={rows}
        rowKey={(r) => r.id}
        columns={[
          { id: 'service', header: t('portal.col.service'), rowHeader: true, primary: true, cell: (r) => (
            r.title
          ), sortValue: (r) => r.title },
          { id: 'needs', header: t('portal.col.needs'), cell: () => <UiBadge tone={UiTone.Info}>{t('portal.sample.needs')}</UiBadge>, unsortable: true },
          { id: 'text', header: t('portal.col.what'), cell: (r) => r.text, unsortable: true },
          { id: 'action', header: t('portal.col.action'), cell: (r) => r.action, unsortable: true },
        ]}
      />
      <PortalPromptDialog prompt={prompt} app={status.app} onClose={() => setPrompt(null)} />
    </UiSection>
  );
}
