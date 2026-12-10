import { CustomerStanding } from '../enums/customer-standing.enum';
import { customerStatus } from '../utils/customer-status.util';
import { LocalAccountNotice } from './LocalAccountNotice';
import { useState } from 'react';
import { AuditKind } from '../../../core/data/enums/audit-kind.enum';
import { AuditMode } from '../../../core/data/enums/audit-mode.enum';
import { DelegationStatus } from '../../../core/data/enums/delegation-status.enum';
import { StoreAction } from '../../../core/data/enums/store-action.enum';
import { UserPopulation } from '../../../core/data/enums/user-population.enum';
import { Assurance } from '../../../core/data/enums/assurance.enum';
import { licenceValid } from '../../../core/data/utils/licence-label.util';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { IconName, UiBadge, UiButton, UiButtonSize, UiButtonVariant, UiConfirmDialog, UiDropdown, UiEmptyState, UiInlineAlert, UiInput, UiSection, UiTable, UiTone, useToast } from '../../../shared/ui';
import { AidLabel } from '../../layout/components/AidLabel';
import { Page } from '../../layout/components/Page';
import { AidKind } from '../../layout/enums/aid-kind.enum';
import { useUaePassAccounts } from '../../sign-in/hooks/use-uae-pass-accounts.hook';
import { NOMINATION_STATUS_LABEL, REPRESENTATIVE_DAYS, REPRESENTATIVE_SERVICES, SIGNATORY_VALIDATED_SCOPE } from '../constants/representative-options.constants';
import { NominationStatus } from '../enums/nomination-status.enum';
import type { RepresentativeGrant } from '../interfaces/representative-grant.interface';
import { findCustomerByIdentifier } from '../utils/find-customer-by-identifier.util';
import { udpAccessBlocked } from '../utils/udp-access-blocked.util';
import { UdpAccessSuspendedAlert } from './UdpAccessSuspendedAlert';

const DAY_MS = 86_400_000;
/** The platform role of the signatory capacity, established from the company records (not named by another user). */
const SIGNATORY_ROLE = 'r-est-signatory';
const SOURCE = 'FRS-UDP-UM V1.0 UC-14 · UM-FR-062 · UM-FR-063 · AC-UM-34 · AC-UM-36 · AC-UM-43 · AC-UM-51';

/**
 * FRS-UDP-UM V1.0 UC-14: only the signatory of the establishment nominates named representatives, each with a task
 * scope and an end date. A nomination grants nothing until the corporate authority process validates it; one beyond the
 * signatory’s own validated authority is not activated; nobody nominates themself. The signatory asks for a change of
 * scope or removes the representative; the right ends at revocation or at its end date. Each step is recorded.
 */
export function RepresentativesPage() {
  const { t, local, formatDate } = useI18n();
  const { person, actingFor } = useSession();
  const { data, sel, dispatch } = useAccessStore();
  const { notify } = useToast();
  const [grants, setGrants] = useState<RepresentativeGrant[]>([]);
  const [who, setWho] = useState('');
  const accounts = useUaePassAccounts();
  const [service, setService] = useState('lic.submit-permit');
  const [days, setDays] = useState('30');
  const [error, setError] = useState<string | null>(null);
  const [changing, setChanging] = useState<RepresentativeGrant | null>(null);
  const [newScope, setNewScope] = useState('');

  const est = actingFor ? sel.findEstablishment(actingFor) : undefined;
  const mine = person && actingFor ? sel.activeDelegation(person.id, actingFor) : undefined;
  const licenceOk = est ? licenceValid(est, sel.today) : false;
  const mayNominate = licenceOk && mine?.roleId === SIGNATORY_ROLE;
  const title = t('reps.title');

  if (person && udpAccessBlocked(person)) {
    return (
      <Page title={title} lead={t('reps.lead')} source={SOURCE}>
        <UdpAccessSuspendedAlert person={person} />
      </Page>
    );
  }
  // SRS-SS-IAMAUTH 5.14 (FR-LOC-06): a local account does not act for an establishment.
  const status = customerStatus(person);
  if (person && status && (status.standing === CustomerStanding.Local || status.standing === CustomerStanding.LocalLinked)) {
    return (
      <Page title={title} lead={t('reps.lead')} source={SOURCE}>
        <LocalAccountNotice status={status} area="representatives" />
      </Page>
    );
  }
  if (!person || !est || !mine) {
    return (
      <Page title={title} lead={t('reps.lead')} source={SOURCE}>
        <UiEmptyState icon={IconName.Building} text={t('reps.chooseFirst')} action={<UiButton to={RoutePath.ChooseEstablishment} icon={IconName.Building}>{t('reps.choose')}</UiButton>} />
      </Page>
    );
  }

  const fromService = data.delegations.filter((d) => d.establishmentId === est.id && d.status === DelegationStatus.Active);
  // Named persons with their own verified sign-in (UAE PASS SOP2 or higher), found by the Emirates ID or ADAFSA Profile ID
  // the signatory enters; an unknown identifier is refused. The signatory is never a candidate (no self-grant).
  const customers = data.people.filter((p) => p.population === UserPopulation.Customer);
  const candidates = customers.filter((p) => p.id !== person.id && (p.assurance === Assurance.Sop2 || p.assurance === Assurance.Sop3));
  // Reviewer aid: the test identifiers that can be nominated.
  const demoIds = candidates.map((p) => {
    const eid = accounts.find((a) => a.personId === p.id)?.emiratesId;
    return `${local(p.name)}: ${[eid, p.udpCid].filter(Boolean).join(' / ')}`;
  }).join(t('common.listSeparator'));
  const name = (id: string): string => { const p = sel.findPerson(id); return p ? local(p.name) : id; };
  const serviceLabel = (value: string): string => t(REPRESENTATIVE_SERVICES.find((s) => s.value === value)?.label ?? 'reps.service.all');
  const withinAuthority = (value: string): boolean => value !== '' && SIGNATORY_VALIDATED_SCOPE.includes(value);
  // After the end date the right cannot be used (AC-UM-09); read at display.
  const statusOf = (g: RepresentativeGrant): NominationStatus => (g.status === NominationStatus.Active && g.until < sel.today ? NominationStatus.Expired : g.status);
  const audit = (kind: AuditKind, subject: string, detail: string): void =>
    dispatch({ type: StoreAction.Audit, event: { at: new Date().toISOString(), kind, actorId: person.id, subject, detail, mode: AuditMode.ActingFor, actedFor: est.id, roleUsed: mine.roleId } });
  const update = (id: string, change: Partial<RepresentativeGrant>): void => setGrants((all) => all.map((g) => (g.id === id ? { ...g, ...change } : g)));

  const nominate = (): void => {
    if (!who.trim()) return setError(t('reps.error.who'));
    if (findCustomerByIdentifier(who, [person], accounts)) return setError(t('reps.error.self'));
    const found = findCustomerByIdentifier(who, candidates, accounts);
    if (!found) return setError(t('reps.error.unknown'));
    const until = new Date(Date.parse(sel.today) + Number(days) * DAY_MS).toISOString().slice(0, 10);
    const next: RepresentativeGrant = { id: `RN-${grants.length + 1}`, personId: found.id, service, until, status: NominationStatus.Pending, requestedService: null };
    setGrants((g) => [...g, next]);
    audit(AuditKind.RepresentativeNominated, found.id, `${est.id} scope=${service || 'all'} until=${until}`);
    notify(t('reps.nominated', { name: name(found.id) }), UiTone.Info);
    setWho('');
    setError(null);
  };
  // Stands in for the external corporate authority process (UM-OP-09): it validates, or refuses a scope beyond the signatory.
  const validate = (g: RepresentativeGrant): void => {
    const scope = g.requestedService ?? g.service;
    if (!withinAuthority(scope)) {
      update(g.id, g.requestedService !== null ? { requestedService: null } : { status: NominationStatus.NotActivated });
      audit(AuditKind.RepresentativeNotActivated, g.personId, `scope=${scope || 'all'} beyond the signatory authority`);
      return notify(t('reps.notActivated', { name: name(g.personId) }), UiTone.Danger);
    }
    if (g.requestedService !== null) {
      update(g.id, { service: g.requestedService, requestedService: null });
      audit(AuditKind.RepresentativeScopeChanged, g.personId, `scope=${g.requestedService}`);
      return notify(t('reps.scopeChanged', { name: name(g.personId) }), UiTone.Success);
    }
    update(g.id, { status: NominationStatus.Active });
    audit(AuditKind.RepresentativeValidated, g.personId, `scope=${scope} until=${g.until}`);
    notify(t('reps.validated', { name: name(g.personId), until: formatDate(g.until) }), UiTone.Success);
  };
  const requestChange = (): void => {
    if (!changing) return;
    update(changing.id, { requestedService: newScope });
    audit(AuditKind.RepresentativeScopeChanged, changing.personId, `requested scope=${newScope || 'all'}, waiting for validation`);
    notify(t('reps.changeRequested', { name: name(changing.personId) }), UiTone.Info);
    setChanging(null);
  };
  const revoke = (g: RepresentativeGrant): void => {
    update(g.id, { status: NominationStatus.Revoked, requestedService: null });
    audit(AuditKind.RepresentativeRevoked, g.personId, `${est.id} by the signatory`);
    notify(t('reps.revoked', { name: name(g.personId) }), UiTone.Info);
  };

  const actions = (g: RepresentativeGrant) => {
    const s = statusOf(g);
    if (!mayNominate || (s !== NominationStatus.Pending && s !== NominationStatus.Active)) return '—';
    const waiting = s === NominationStatus.Pending || g.requestedService !== null;
    return (
      <div className="u-cluster">
        {waiting && <UiButton size={UiButtonSize.Sm} variant={UiButtonVariant.Secondary} icon={IconName.CheckCircle} onClick={() => validate(g)}>{t('reps.simulateValidation')}</UiButton>}
        {s === NominationStatus.Active && g.requestedService === null && (
          <UiButton size={UiButtonSize.Sm} variant={UiButtonVariant.Secondary} icon={IconName.Edit} onClick={() => { setChanging(g); setNewScope(g.service); }}>{t('reps.changeScope')}</UiButton>
        )}
        <UiButton size={UiButtonSize.Sm} variant={UiButtonVariant.Ghost} icon={IconName.XCircle} onClick={() => revoke(g)}>{t('reps.revoke')}</UiButton>
      </div>
    );
  };

  return (
    <Page title={title} lead={t('reps.lead')} source={SOURCE}>
      <UiInlineAlert icon={IconName.Building}>{t('reps.for', { establishment: local(est.name) })}</UiInlineAlert>

      {mayNominate ? (
        <UiSection title={t('reps.grantTitle')} icon={IconName.UserPlus} lead={t('reps.grantLead')} card>
          <p className="u-muted">
            {t('reps.authority', { scope: SIGNATORY_VALIDATED_SCOPE.map(serviceLabel).join(t('common.listSeparator')) })}
          </p>
          <div className="u-cluster">
            <UiInput label={t('reps.field.identifier')} placeholder={t('reps.field.identifierPlaceholder')} dir="ltr" autoComplete="off" value={who} onChange={setWho} />
            <UiDropdown label={t('reps.field.service')} value={service} onChange={setService} options={REPRESENTATIVE_SERVICES.map((s) => ({ value: s.value, label: t(s.label) }))} />
            <UiDropdown label={t('reps.field.days')} value={days} onChange={setDays} options={REPRESENTATIVE_DAYS.map((d) => ({ value: String(d), label: t('reps.days', { count: d }) }))} />
          </div>
          <AidLabel kind={AidKind.Demo} text={t('reps.demoIds', { ids: demoIds })} />
          {error && <UiInlineAlert tone={UiTone.Danger} live>{error}</UiInlineAlert>}
          <div className="u-cluster">
            <UiButton icon={IconName.UserPlus} onClick={nominate}>{t('reps.nominate')}</UiButton>
          </div>
          <UiInlineAlert icon={IconName.Info}>{t('reps.rules')}</UiInlineAlert>
        </UiSection>
      ) : (
        <UiInlineAlert icon={IconName.Lock}>{t(licenceOk ? 'reps.notOwner' : 'msg.customer.licence')}</UiInlineAlert>
      )}

      <UiSection title={t('reps.granted.title')} icon={IconName.Users} lead={t('reps.granted.lead')}>
        {grants.length === 0 ? (
          <UiEmptyState icon={IconName.Users} text={t('reps.none')} />
        ) : (
          <UiTable<RepresentativeGrant>
            caption={t('reps.granted.title')}
            rows={grants}
            rowKey={(g) => g.id}
            columns={[
              { id: 'who', header: t('reps.field.who'), rowHeader: true, primary: true, cell: (g) => name(g.personId) },
              {
                id: 'service', header: t('reps.field.service'),
                cell: (g) => (g.requestedService !== null ? `${serviceLabel(g.service)} → ${serviceLabel(g.requestedService)} (${t('reps.status.changePending')})` : serviceLabel(g.service)),
              },
              { id: 'until', header: t('reps.col.until'), cell: (g) => formatDate(g.until) },
              { id: 'status', header: t('reps.col.status'), cell: (g) => { const s = NOMINATION_STATUS_LABEL[statusOf(g)]; return <UiBadge tone={s.tone}>{t(s.label)}</UiBadge>; } },
              { id: 'action', header: t('reps.col.action'), cell: actions },
            ]}
          />
        )}
        <UiInlineAlert icon={IconName.Info}>
          {t('reps.removedKeeps')}
        </UiInlineAlert>
      </UiSection>

      <UiSection title={t('reps.fromService.title')} icon={IconName.Link} lead={t('reps.fromService.lead')}>
        <UiTable
          caption={t('reps.fromService.title')}
          rows={fromService}
          rowKey={(d) => d.id}
          columns={[
            { id: 'who', header: t('reps.field.who'), rowHeader: true, primary: true, cell: (d) => name(d.personId) },
            { id: 'capacity', header: t('reps.col.capacity'), cell: (d) => local(d.capacity) },
            { id: 'until', header: t('reps.col.until'), cell: (d) => formatDate(d.validUntil) },
            { id: 'case', header: t('reps.col.case'), cell: (d) => d.caseRef ?? '—' },
          ]}
        />
      </UiSection>

      <UiConfirmDialog
        open={changing !== null}
        title={changing ? t('reps.change.title', { name: name(changing.personId) }) : ''}
        message={t('reps.change.lead')}
        confirmLabel={t('reps.change.send')}
        confirmIcon={IconName.Send}
        cancelLabel={t('common.cancel')}
        onConfirm={requestChange}
        onCancel={() => setChanging(null)}
      >
        <UiDropdown label={t('reps.field.service')} value={newScope} onChange={setNewScope} options={REPRESENTATIVE_SERVICES.map((s) => ({ value: s.value, label: t(s.label) }))} />
      </UiConfirmDialog>
    </Page>
  );
}
