import { assuranceKey } from '../../../core/data/utils/assurance-label.util';
import type { Person } from '../../../core/data/interfaces/person.interface';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { UiAvatar, UiAvatarSize, UiButton, UiButtonVariant, UiKeyValue, UiTag } from '../../../shared/ui';
import { PROVIDER_LABEL } from '../constants/sign-in-page.constants';
import type { PersonaCardProps } from '../interfaces/persona-card-props.interface';

/** The token claims the services read (SRS-SS-IAMAUTH), shown so testers see what each persona carries. */
function Claims({ person }: { person: Person }) {
  const { t } = useI18n();
  const claims: [string, string | null][] = [
    ['oid', person.oid],
    ['loa', person.assurance],
    ['udp_cid', person.udpCid],
    ['customer_type', person.customerType],
  ];
  return (
    <details className="claims">
      <summary>{t('signIn.claims')}</summary>
      <UiKeyValue items={claims.filter(([, v]) => v).map(([name, v]) => ({ id: name, label: name, value: <UiTag>{v ?? ''}</UiTag> }))} />
      <p className="u-muted">{t('signIn.claimsNote')}</p>
    </details>
  );
}

/** One test persona: who they are, how they sign in, and a one-click sign-in. */
export function PersonaCard({ person, onSignIn }: PersonaCardProps) {
  const { t, local } = useI18n();
  const name = local(person.name);
  return (
    <li className="persona">
      <div className="persona__head">
        <UiAvatar name={name} src={person.avatar} size={UiAvatarSize.Xl} />
        <div className="persona__who">
          <h3 className="persona__name">{name}</h3>
          <p className="persona__role">{local(person.title)}{person.orgUnit ? ` · ${local(person.orgUnit)}` : ''}</p>
        </div>
      </div>
      <p className="persona__meta">
        <span>{t(PROVIDER_LABEL[person.provider])}</span>
        <UiTag>{t(assuranceKey(person.assurance))}</UiTag>
      </p>
      <Claims person={person} />
      <UiButton fullWidth variant={UiButtonVariant.Secondary} className="persona__go" onClick={() => onSignIn(person)}>{t('signIn.as', { name })}</UiButton>
    </li>
  );
}
