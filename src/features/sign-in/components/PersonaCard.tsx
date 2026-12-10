import { assuranceKey } from '../../../core/data/utils/assurance-label.util';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { UiAvatar, UiAvatarSize, UiButton, UiButtonVariant, UiTag } from '../../../shared/ui';
import { PROVIDER_LABEL } from '../constants/sign-in-page.constants';
import type { PersonaCardProps } from '../interfaces/persona-card-props.interface';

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
      <UiButton fullWidth variant={UiButtonVariant.Secondary} className="persona__go" onClick={() => onSignIn(person)}>{t('signIn.as', { name })}</UiButton>
    </li>
  );
}
