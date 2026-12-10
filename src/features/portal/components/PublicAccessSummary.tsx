import { ALL_PUBLIC_ACTIONS, ALL_PUBLIC_GROUPS, PUBLIC_TYPE_RULES } from '../../../core/authz/constants/public-type-rules.dummy';
import { PublicAction } from '../../../core/authz/enums/public-action.enum';
import { PublicServiceGroup } from '../../../core/authz/enums/public-service-group.enum';
import { PublicUserType } from '../../../core/authz/enums/public-user-type.enum';
import type { Person } from '../../../core/data/interfaces/person.interface';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiBadge, UiButton, UiButtonVariant, UiIcon, UiSection, UiTag, UiTone } from '../../../shared/ui';
import type { CustomerStatus } from '../interfaces/customer-status.interface';
import { PUBLIC_TYPE_LABEL as TYPE_LABEL } from '../constants/public-type-label.constants';
import { publicUserType } from '../utils/public-user-type.util';

const TYPE_TEXT: Record<PublicUserType, TranslationKey> = {
  [PublicUserType.Citizen]: 'publicType.citizenText',
  [PublicUserType.Resident]: 'publicType.residentText',
  [PublicUserType.Visitor]: 'publicType.visitorText',
  [PublicUserType.Basic]: 'publicType.basicText',
  [PublicUserType.TradePartner]: 'publicType.tradePartnerText',
  [PublicUserType.AppUser]: 'publicType.appUserText',
};
const GROUP_LABEL: Record<PublicServiceGroup, TranslationKey> = {
  [PublicServiceGroup.Individual]: 'publicType.group.individual',
  [PublicServiceGroup.CitizenOnly]: 'publicType.group.citizenOnly',
  [PublicServiceGroup.Visitor]: 'publicType.group.visitor',
  [PublicServiceGroup.Trade]: 'publicType.group.trade',
  [PublicServiceGroup.OwnApplication]: 'publicType.group.ownApplication',
};
const ACTION_LABEL: Record<PublicAction, TranslationKey> = {
  [PublicAction.Browse]: 'publicType.action.browse',
  [PublicAction.Enquire]: 'publicType.action.enquire',
  [PublicAction.SaveDraft]: 'publicType.action.saveDraft',
  [PublicAction.Submit]: 'publicType.action.submit',
  [PublicAction.SignDeclaration]: 'publicType.action.sign',
  [PublicAction.ActForEstablishment]: 'publicType.action.actFor',
};
/** How the user could get more, in plain words (AS-DEC-15: no codes). */
const REMEDY: Partial<Record<PublicUserType, TranslationKey>> = {
  [PublicUserType.Basic]: 'publicType.remedy.upgrade',
  [PublicUserType.AppUser]: 'publicType.remedy.link',
  [PublicUserType.Visitor]: 'publicType.remedy.visitor',
};

/** One rule as the reviewer reads it: the plain text and the SRS lines it comes from. */
interface RuleLine { key: TranslationKey; sources: string[] }

/** What applies to every public user, whatever the type (SRS-SS-IAMAUTH 4.4, 4.5, 5.14). */
const RECORD_RULES: RuleLine[] = [
  { key: 'publicType.records.own', sources: ['FR-CU-07', 'FR-CU-08'] },
  { key: 'publicType.records.notFound', sources: ['DR-11', 'VE-005'] },
  { key: 'publicType.records.masked', sources: ['FR-DP-02', 'NFR-09'] },
  // FRS-UDP-UM V1.0 settles it for User Management: no automatic access; history only if the domain allows it.
  { key: 'publicType.records.previousOwner', sources: ['UM-FR-045', 'AC-UM-27'] },
];
const ESTABLISHMENT_RULES: RuleLine[] = [
  { key: 'publicType.est.list', sources: ['FR-EST-01'] },
  { key: 'publicType.est.switch', sources: ['FR-EST-02'] },
  { key: 'publicType.est.roles', sources: ['FR-EST-03', 'FR-EST-04'] },
  { key: 'publicType.est.stop', sources: ['FR-EST-05', 'FR-EST-06'] },
  { key: 'publicType.est.external', sources: ['FR-CH-02'] },
];
const LEGACY_RULES: RuleLine[] = [
  { key: 'publicType.legacy.ownApp', sources: ['FR-LOC-06', 'UM-FR-031', 'UM-FR-064'] },
  { key: 'publicType.legacy.noEstablishment', sources: ['FR-LOC-06', 'AC-21', 'UM-FR-044'] },
  { key: 'publicType.legacy.link', sources: ['FR-LOC-07', 'AC-22', 'UM-FR-065', 'UM-FR-066', 'BR-UM-20'] },
  { key: 'publicType.legacy.shared', sources: ['UM-FR-067', 'UM-FR-068', 'BR-UM-19', 'AC-UM-38'] },
];
const OPEN_POINTS: RuleLine[] = [
  { key: 'publicType.open.services', sources: ['Q-05'] },
  { key: 'publicType.open.profile', sources: ['UM-OP-02', 'UM-FR-034'] },
  { key: 'publicType.open.registration', sources: ['UM-OP-27', 'Q-LOC-03'] },
];

function Rules({ title, lines }: { title: string; lines: RuleLine[] }) {
  const { t } = useI18n();
  return (
    <div className="public-access__block">
      <h3 className="public-access__head">{title}</h3>
      <ul className="public-access__rules">
        {lines.map((l) => (
          <li key={l.key}>
            <span>{t(l.key)}</span>
            <span className="public-access__refs">{l.sources.map((s) => <UiTag key={s}>{s}</UiTag>)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * After sign-in: who the system takes the customer to be and what that lets them do (SRS-SS-IAMAUTH 4.4,
 * FR-CU-03 to FR-CU-06, FR-LOC-06). Signing in grants nothing by itself; this is the effect of the type.
 */
export function PublicAccessSummary({ person, status, inDrawer }: { person: Person; status: CustomerStatus; inDrawer?: boolean }) {
  const { t } = useI18n();
  const type = publicUserType(person, status);
  const rule = PUBLIC_TYPE_RULES[type];
  const groups = type === PublicUserType.AppUser ? [PublicServiceGroup.OwnApplication] : ALL_PUBLIC_GROUPS;
  const remedy = REMEDY[type];

  const badge = <UiBadge tone={UiTone.Info}>{`${t(TYPE_LABEL[type])} · ${status.loa}`}</UiBadge>;
  const content = (
    <>
      <p className="public-access__intro">{t(TYPE_TEXT[type], { app: status.app ?? '' })}</p>
      <div className="public-access__grid">
        <div>
          <h3 className="public-access__head">{t('publicType.services')}</h3>
          <ul className="public-access__list">
            {groups.map((g) => {
              const ok = rule.services.includes(g);
              return (
                <li key={g} className={ok ? 'is-yes' : 'is-no'}>
                  <UiIcon name={ok ? IconName.CheckCircle : IconName.XCircle} />
                  <span>{t(GROUP_LABEL[g], { app: status.app ?? '' })}</span>
                  <span className="u-visually-hidden">{t(ok ? 'publicType.allowed' : 'publicType.notAllowed')}</span>
                </li>
              );
            })}
          </ul>
        </div>
        <div>
          <h3 className="public-access__head">{t('publicType.actions')}</h3>
          <ul className="public-access__list">
            {ALL_PUBLIC_ACTIONS.map((a) => {
              const ok = rule.actions.includes(a);
              return (
                <li key={a} className={ok ? 'is-yes' : 'is-no'}>
                  <UiIcon name={ok ? IconName.CheckCircle : IconName.XCircle} />
                  <span>{t(ACTION_LABEL[a])}</span>
                  <span className="u-visually-hidden">{t(ok ? 'publicType.allowed' : 'publicType.notAllowed')}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      {remedy && (
        <div className="public-access__remedy">
          <p>{t(remedy)}</p>
          {type === PublicUserType.AppUser && <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Link} to={RoutePath.LinkUaePass}>{t('upgrade.link.button')}</UiButton>}
        </div>
      )}
      <Rules title={t('publicType.records.title')} lines={RECORD_RULES} />
      {type === PublicUserType.AppUser ? (
        <Rules title={t('publicType.legacy.title')} lines={LEGACY_RULES} />
      ) : (
        <Rules title={t('publicType.est.title')} lines={ESTABLISHMENT_RULES} />
      )}
      <details className="public-access__open">
        <summary>{t('publicType.open.title')}</summary>
        <Rules title={t('publicType.open.lead')} lines={OPEN_POINTS} />
      </details>
      <p className="public-access__note u-muted">
        {t('publicType.note')} {rule.sources.map((s) => <UiTag key={s}>{s}</UiTag>)}
      </p>
    </>
  );

  // In the help drawer the drawer gives the heading; on a page it is its own section.
  if (inDrawer) {
    return (
      <div className="public-access u-stack">
        <p className="u-muted">{t('publicType.lead')}</p>
        <div>{badge}</div>
        {content}
      </div>
    );
  }
  return (
    <UiSection title={t('publicType.title')} icon={IconName.Shield} lead={t('publicType.lead')} actions={badge} card>
      {content}
    </UiSection>
  );
}
