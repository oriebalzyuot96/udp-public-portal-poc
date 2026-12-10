import { useState } from 'react';
import { useNavigate } from 'react-router';
import { AuditKind } from '../../../core/data/enums/audit-kind.enum';
import { StoreAction } from '../../../core/data/enums/store-action.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { IconName, UiBadge, UiButton, UiButtonSize, UiButtonVariant, UiConfirmDialog, UiEmptyState, UiInlineAlert, UiInput, UiKeyValue, UiSection, UiTable, UiTag, UiTone, useToast } from '../../../shared/ui';
import { Page } from '../../layout/components/Page';
import { ZADNA_EXPOSURE } from '../constants/zadna-exposure.constants';
import { ZADNA_RATINGS } from '../constants/zadna-ratings.constants';
import { ZadnaOperation } from '../enums/zadna-operation.enum';
import type { ZadnaExposureRow } from '../interfaces/zadna-exposure-row.interface';
import type { ZadnaRating } from '../interfaces/zadna-rating.interface';

/** The access class recorded for an anonymous public read (FRS-UDP-UM V1.0 11.4). */
const ACCESS_CLASS = 'public-read';
/** Who the audit names for a visitor: no customer identity is required or created. */
const ANONYMOUS = 'anonymous';
const PROTECTED: { op: ZadnaOperation; label: TranslationKey; icon: IconName }[] = [
  { op: ZadnaOperation.SubmitInquiry, label: 'zadna.op.inquiry', icon: IconName.Mail },
  { op: ZadnaOperation.SubmitFeedback, label: 'zadna.op.feedback', icon: IconName.Send },
  { op: ZadnaOperation.ViewHistory, label: 'zadna.op.history', icon: IconName.Clock },
];

/**
 * FRS-UDP-UM V1.0 UC-16, UM-FR-060, BR-UM-18: a visitor reads the latest published ZADNA Rating result without signing
 * in. Only the published grade and date are returned. Inquiries, feedback and the history are protected: the visitor
 * is asked to sign in and sees nothing of them. The public read creates no profile, role or right to act.
 */
export function ZadnaPublicPage() {
  const { t, local, formatDate } = useI18n();
  const { person } = useSession();
  const { dispatch } = useAccessStore();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState<ZadnaRating | null>(null);
  const [asked, setAsked] = useState<ZadnaOperation | null>(null);

  const record = (subject: string, detail: string): void =>
    dispatch({ type: StoreAction.Audit, event: { at: new Date().toISOString(), kind: AuditKind.PublicOperationAccessed, actorId: person?.id ?? ANONYMOUS, subject, detail } });

  const q = query.trim().toLowerCase();
  const found = ZADNA_RATINGS.filter((r) => !q || r.name.en.toLowerCase().includes(q) || r.name.ar.includes(query.trim()) || r.area.en.toLowerCase().includes(q) || r.area.ar.includes(query.trim()));

  const show = (r: ZadnaRating): void => {
    setShown(r);
    record(`zadna:${r.id}:${ZadnaOperation.ViewLatest}`, `access-class=${ACCESS_CLASS} decision=allowed`);
  };
  const ask = (op: ZadnaOperation): void => {
    if (person) return notify(t('zadna.signedIn'), UiTone.Info);
    setAsked(op);
    record(`zadna:${shown?.id ?? ''}:${op}`, 'access-class=protected decision=sign-in-required');
  };
  const cell = (key: TranslationKey) => {
    const tone = key === 'zadna.exp.allowed' ? UiTone.Success : key === 'zadna.exp.notAllowed' ? UiTone.Danger : UiTone.Neutral;
    return <UiBadge tone={tone}>{t(key)}</UiBadge>;
  };

  return (
    <Page
      title={t('zadna.title')}
      lead={t('zadna.lead')}
      source="FRS-UDP-UM V1.0 UC-16 · UM-FR-060 · BR-UM-18 · AC-UM-31 · AC-UM-47"
    >
      <UiInlineAlert icon={IconName.Globe}>{t('zadna.noSignIn')}</UiInlineAlert>

      <UiSection title={t('zadna.search.title')} icon={IconName.Search} card>
        <p className="u-muted">{t('zadna.sampleNote')}</p>
        <UiInput label={t('zadna.search.label')} placeholder={t('zadna.search.placeholder')} value={query} onChange={setQuery} />
        {found.length === 0 ? (
          <UiEmptyState icon={IconName.Search} text={t('zadna.search.none')} />
        ) : (
          <UiTable<ZadnaRating>
            caption={t('zadna.search.title')}
            rows={found}
            rowKey={(r) => r.id}
            columns={[
              { id: 'name', header: t('zadna.col.name'), rowHeader: true, primary: true, cell: (r) => local(r.name) },
              { id: 'area', header: t('zadna.col.area'), cell: (r) => local(r.area) },
              { id: 'action', header: t('zadna.col.action'), cell: (r) => <UiButton size={UiButtonSize.Sm} variant={UiButtonVariant.Secondary} icon={IconName.Eye} onClick={() => show(r)}>{t('zadna.show')}</UiButton> },
            ]}
          />
        )}
      </UiSection>

      {shown && (
        <UiSection title={t('zadna.result.title', { name: local(shown.name) })} icon={IconName.Flag} lead={t('zadna.result.lead')} card>
          <UiKeyValue
            items={[
              { id: 'grade', label: t('zadna.result.grade'), value: <UiBadge tone={UiTone.Info}>{shown.grade}</UiBadge> },
              { id: 'date', label: t('zadna.result.date'), value: formatDate(shown.publishedAt) },
              { id: 'area', label: t('zadna.col.area'), value: local(shown.area) },
            ]}
          />
          <div className="u-cluster">
            {PROTECTED.map((p) => (
              <UiButton key={p.op} variant={UiButtonVariant.Secondary} icon={p.icon} onClick={() => ask(p.op)}>{t(p.label)}</UiButton>
            ))}
          </div>
          <p className="u-muted">{t('zadna.result.protected')}</p>
        </UiSection>
      )}

      <UiSection title={t('zadna.exposure.title')} icon={IconName.Shield} lead={t('zadna.exposure.lead')}>
        <UiTable<ZadnaExposureRow>
          caption={t('zadna.exposure.title')}
          rows={ZADNA_EXPOSURE}
          rowKey={(r) => r.operation}
          columns={[
            { id: 'op', header: t('zadna.exposure.col.op'), rowHeader: true, primary: true, cell: (r) => t(r.label) },
            { id: 'anon', header: t('zadna.exposure.col.anonymous'), cell: (r) => cell(r.anonymous) },
            { id: 'customer', header: t('zadna.exposure.col.customer'), cell: (r) => cell(r.customer) },
            { id: 'owner', header: t('zadna.exposure.col.owner'), cell: (r) => cell(r.owner) },
          ]}
        />
        <p className="u-muted">
          {t('zadna.exposure.note')} <UiTag>UM-OP-29</UiTag> <UiTag>AC-UM-32</UiTag>
        </p>
      </UiSection>

      <UiConfirmDialog
        open={asked !== null}
        title={t('zadna.signIn.title')}
        message={t('zadna.signIn.lead')}
        confirmLabel={t('zadna.signIn.go')}
        confirmIcon={IconName.Fingerprint}
        cancelLabel={t('common.cancel')}
        onConfirm={() => { setAsked(null); navigate(RoutePath.CustomerSignIn); }}
        onCancel={() => setAsked(null)}
      />
    </Page>
  );
}
