import { useState } from 'react';
import { Navigate } from 'react-router';
import { REGION_LABEL } from '../../../core/authz/constants/labels.constants';
import { AuditKind } from '../../../core/data/enums/audit-kind.enum';
import { DelegationStatus } from '../../../core/data/enums/delegation-status.enum';
import { StoreAction } from '../../../core/data/enums/store-action.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { assuranceKey } from '../../../core/data/utils/assurance-label.util';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { IconName, UiBadge, UiButton, UiButtonSize, UiButtonVariant, UiConfirmDialog, UiConfirmTone, UiInlineAlert, UiSection, UiTable, UiTag, UiTextarea, UiTone, maskEmiratesId, useToast } from '../../../shared/ui';
import { AidLabel } from '../../layout/components/AidLabel';
import { Page } from '../../layout/components/Page';
import { AidKind } from '../../layout/enums/aid-kind.enum';
import { PROVIDER_LABEL } from '../../sign-in/constants/sign-in-page.constants';
import { DATA_SHARES } from '../constants/data-shares.constants';
import { ShareBasis } from '../enums/share-basis.enum';
import type { DataShare } from '../interfaces/data-share.interface';
import type { MyDataRow } from '../interfaces/my-data-row.interface';
import { MyActedFor } from './MyActedFor';
import { MyContactPreferences } from './MyContactPreferences';
import { CONSENT_FIELDS } from '../../sign-in/constants/sign-in-flow.constants';
import { useUaePassAccounts } from '../../sign-in/hooks/use-uae-pass-accounts.hook';
import { LEGACY_ACCOUNTS } from '../../../core/http/constants/mock-directory.constants';
import { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import { udpAccessBlocked } from '../utils/udp-access-blocked.util';
import { UdpAccessSuspendedAlert } from './UdpAccessSuspendedAlert';

/**
 * FR-DP-05: the personal data UDP holds about the customer, with a correction request per item and a deletion request
 * that follows the retention rules and legal holds. FR-DP-06: who the data is shared with, on a recorded legal basis
 * or on the customer’s consent, which they may withdraw.
 */
export function MyDataPage() {
  const { t, local } = useI18n();
  const { person } = useSession();
  const { sel, dispatch } = useAccessStore();
  const { notify } = useToast();
  const [correcting, setCorrecting] = useState<MyDataRow | null>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [withdrawn, setWithdrawn] = useState<string[]>([]);
  const uaePassAccounts = useUaePassAccounts();
  if (!person) return <Navigate to={RoutePath.SignIn} replace />;

  const reference = (prefix: string): string => `${prefix}-${String(Date.now()).slice(-5)}`;
  const record = (subject: string, detail: string): void =>
    dispatch({ type: StoreAction.Audit, event: { at: new Date().toISOString(), kind: AuditKind.DataRequest, actorId: person.id, subject, detail } });

  const establishments = sel.delegationsOf(person.id).filter((d) => d.status === DelegationStatus.Active).map((d) => {
    const est = sel.findEstablishment(d.establishmentId);
    return est ? local(est.name) : d.establishmentId;
  });
  const fromUaePass = t('myData.source.uaePass');
  const fromIcp = t('myData.source.icp');
  // An existing application account not yet linked has no UAE PASS identity in UDP.
  const account = person.provider === IdentityProvider.UaePass ? uaePassAccounts.find((a) => a.personId === person.id) : undefined;
  const legacy = person.provider === IdentityProvider.LocalAccount ? LEGACY_ACCOUNTS.find((a) => a.personId === person.id) : undefined;
  const blocked = udpAccessBlocked(person);
  // FRS-UDP-UM V1.0 UM-FR-019, UM-FR-061, 11.2: the stable ADAFSA Profile ID, the identity-provider subject, the sign-in
  // identifiers and the identity evidence are four different things. Identity data comes from ICP and is not changed here.
  const identity = account?.emiratesId
    ? t('myData.identity.eid', { value: maskEmiratesId(account.emiratesId) })
    : account?.unifiedNumber
      ? t('myData.identity.noEid', { value: account.unifiedNumber })
      : legacy ? t('myData.identity.legacy') : '—';
  const rows: MyDataRow[] = [
    { id: 'profile', label: t('myData.item.profileId'), value: person.udpCid ?? '—', source: t('myData.source.customerMgmt'), correctable: false },
    { id: 'name', label: t('myData.item.name'), value: local(person.name), source: legacy ? legacy.app : fromIcp, correctable: false },
    { id: 'identity', label: t('myData.item.identity'), value: identity, source: legacy ? legacy.app : fromIcp, correctable: false },
    { id: 'subject', label: t('myData.item.subject'), value: person.oid, source: t(PROVIDER_LABEL[person.provider]), correctable: false },
    legacy
      ? { id: 'alias', label: t('myData.item.alias'), value: t('myData.alias.value', { name: legacy.username ?? legacy.email, app: legacy.app }), source: legacy.app, correctable: false }
      : { id: 'signin', label: t('myData.item.signInIds'), value: account ? `${account.email} · +${account.mobile}` : '—', source: fromUaePass, correctable: false },
    { id: 'type', label: t('myData.item.type'), value: local(person.title), source: legacy ? legacy.app : fromUaePass, correctable: false },
    { id: 'loa', label: t('myData.item.loa'), value: t(assuranceKey(person.assurance)), source: t(PROVIDER_LABEL[person.provider]), correctable: false },
    { id: 'region', label: t('myData.item.region'), value: person.region ? t(REGION_LABEL[person.region]) : '—', source: t('myData.source.you'), correctable: !blocked },
    { id: 'establishments', label: t('myData.item.establishments'), value: blocked ? t('udpAccess.notNow') : establishments.join(t('common.listSeparator')) || '—', source: t('myData.source.delegation'), correctable: false },
  ];

  const closeCorrection = (): void => {
    setCorrecting(null);
    setText('');
    setError(null);
  };
  const sendCorrection = (): void => {
    if (!correcting) return;
    if (!text.trim()) return setError(t('myData.correction.required'));
    const ref = reference('COR');
    record(`correction:${correcting.id}`, ref);
    notify(t('myData.correction.sent', { ref }), UiTone.Success);
    closeCorrection();
  };
  const sendDeletion = (): void => {
    const ref = reference('DEL');
    record('deletion', ref);
    notify(t('myData.deletion.sent', { ref }), UiTone.Info);
    setDeleting(false);
  };
  const withdraw = (share: DataShare): void => {
    setWithdrawn((w) => [...w, share.id]);
    record(`consent-withdrawn:${share.id}`, local(share.partner));
    notify(t('myData.share.withdrawnToast', { partner: local(share.partner) }), UiTone.Success);
  };

  return (
    <Page title={t('myData.title')} lead={t('myData.lead')} source="SRS-SS-IAMAUTH FR-DP-05 · FR-DP-06 · FRS-UDP-UM V1.0 UM-FR-019 · UM-FR-061 · 11.2">
      {blocked && <UdpAccessSuspendedAlert person={person} />}
      <UiSection title={t('myData.held')} icon={IconName.User}>
        <UiTable<MyDataRow>
          caption={t('myData.held')}
          rows={rows}
          rowKey={(r) => r.id}
          columns={[
            { id: 'label', header: t('myData.col.item'), rowHeader: true, cell: (r) => r.label },
            { id: 'value', header: t('myData.col.value'), primary: true, cell: (r) => <bdi>{r.value}</bdi> },
            { id: 'source', header: t('myData.col.source'), cell: (r) => r.source },
            {
              id: 'action', header: t('myData.col.action'),
              cell: (r) => r.correctable
                ? <UiButton size={UiButtonSize.Sm} variant={UiButtonVariant.Secondary} icon={IconName.Edit} onClick={() => setCorrecting(r)}>{t('myData.correction.button')}</UiButton>
                : <span className="u-muted">{t('myData.correction.elsewhere')}</span>,
            },
          ]}
        />
        <UiInlineAlert icon={IconName.Info}>
          {t('myData.ids.note')} <UiTag>UM-FR-019</UiTag> <UiTag>UM-FR-061</UiTag> <UiTag>BR-UM-20</UiTag>
        </UiInlineAlert>
        <div className="u-cluster">
          <UiButton variant={UiButtonVariant.Ghost} icon={IconName.Minus} onClick={() => setDeleting(true)}>{t('myData.deletion.button')}</UiButton>
        </div>
      </UiSection>

      <UiSection title={t('consent.mine.title')} icon={IconName.Shield} lead={t('consent.mine.lead')}>
        <UiTable<(typeof CONSENT_FIELDS)[number]>
          caption={t('consent.mine.title')}
          rows={CONSENT_FIELDS}
          rowKey={(f) => f.label}
          columns={[
            { id: 'what', header: t('consent.col.what'), rowHeader: true, primary: true, cell: (f) => t(f.label) },
            { id: 'why', header: t('consent.col.why'), cell: (f) => t(f.purpose) },
            { id: 'who', header: t('consent.col.who'), cell: (f) => t(f.usedBy) },
          ]}
        />
      </UiSection>

      <MyContactPreferences person={person} />
      <MyActedFor person={person} />

      <UiSection title={t('myData.share.title')} icon={IconName.Link} lead={t('myData.share.lead')}>
        <AidLabel kind={AidKind.Sample} />
        <UiTable<DataShare>
          caption={t('myData.share.title')}
          rows={DATA_SHARES}
          rowKey={(s) => s.id}
          columns={[
            { id: 'partner', header: t('myData.share.col.partner'), rowHeader: true, cell: (s) => local(s.partner) },
            { id: 'data', header: t('myData.share.col.data'), primary: true, cell: (s) => local(s.data) },
            {
              id: 'basis', header: t('myData.share.col.basis'),
              cell: (s) => s.basis === ShareBasis.Consent
                ? <UiBadge tone={withdrawn.includes(s.id) ? UiTone.Neutral : UiTone.Info}>{t(withdrawn.includes(s.id) ? 'myData.share.withdrawn' : 'myData.share.consent', { date: s.reference })}</UiBadge>
                : <UiBadge tone={UiTone.Neutral}>{t('myData.share.legal', { ref: s.reference })}</UiBadge>,
            },
            {
              id: 'action', header: t('myData.col.action'),
              cell: (s) => s.basis === ShareBasis.Consent && !withdrawn.includes(s.id)
                ? <UiButton size={UiButtonSize.Sm} variant={UiButtonVariant.Secondary} icon={IconName.XCircle} onClick={() => withdraw(s)}>{t('myData.share.withdraw')}</UiButton>
                : '—',
            },
          ]}
        />
        <UiInlineAlert icon={IconName.Info}>{t('myData.share.note')}</UiInlineAlert>
      </UiSection>

      <UiConfirmDialog
        open={correcting !== null}
        title={correcting ? t('myData.correction.title', { item: correcting.label }) : ''}
        message={t('myData.correction.lead')}
        confirmLabel={t('myData.correction.send')}
        confirmIcon={IconName.Send}
        cancelLabel={t('common.cancel')}
        onConfirm={sendCorrection}
        onCancel={closeCorrection}
      >
        <UiTextarea label={t('myData.correction.field')} placeholder={t('myData.correction.placeholder')} value={text} onChange={setText} error={error} rows={3} />
      </UiConfirmDialog>
      <UiConfirmDialog
        open={deleting}
        tone={UiConfirmTone.Warning}
        title={t('myData.deletion.title')}
        message={t('myData.deletion.lead')}
        confirmLabel={t('myData.deletion.send')}
        confirmIcon={IconName.Send}
        cancelLabel={t('common.cancel')}
        onConfirm={sendDeletion}
        onCancel={() => setDeleting(false)}
      />
    </Page>
  );
}
