import { Link } from 'react-router';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import type { UaePassButtonProps } from '../interfaces/uae-pass-button-props.interface';
import '../styles/uae-pass.scss';

/** "Sign in with UAE PASS": white, dark outline, the coloured fingerprint on the reading end. */
export function UaePassButton({ to }: UaePassButtonProps) {
  const { t } = useI18n();
  return (
    <Link to={to} className="uae-btn">
      <span className="uae-btn__label">{t('customer.uaePass')}</span>
      <span className="uae-btn__print" aria-hidden="true" />
    </Link>
  );
}
