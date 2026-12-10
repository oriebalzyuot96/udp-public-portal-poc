import { useSearchParams } from 'react-router';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonVariant, UiIcon, UiInlineAlert, UiTone } from '../../../shared/ui';
import { FlowLook } from '../enums/flow-look.enum';
import { SignInError } from '../enums/sign-in-error.enum';
import { FlowFrame } from './FlowFrame';
import { UaePassButton } from './UaePassButton';

/**
 * ADAFSA's customer sign-in (External ID hosted page, SRS-SS-IAMAUTH 4.4, 5.14): UAE PASS for everyone,
 * and email with password only for people who already had an account in a legacy public application.
 */
export function CustomerSignInPage() {
  const { t } = useI18n();
  const [query] = useSearchParams();
  const error = query.get('error');

  return (
    <FlowFrame help={<p>{t('help.flow.customer')}</p>} look={FlowLook.Adafsa} title={t('customer.title')} back={{ to: RoutePath.SignIn, label: t('flow.backToPersonas') }}>
      <div className="flow-door">
        <section className="flow-card flow-card--hero" aria-labelledby="customer-title">
          <img className="flow-card__logo" src={`${import.meta.env.BASE_URL}brand/adafsa-logo.png`} alt={t('app.org')} />
          <div className="flow-card__head">
            <h1 id="customer-title" className="flow-card__title">{t('customer.title')}</h1>
            <p className="flow-card__lead">{t('customer.lead')}</p>
          </div>

          {error === SignInError.Cancelled && <UiInlineAlert tone={UiTone.Warning} live>{t('customer.error.cancelled')}</UiInlineAlert>}
          {error === SignInError.Timeout && <UiInlineAlert tone={UiTone.Warning} live>{t('customer.error.timeout')}</UiInlineAlert>}
          {error === SignInError.WrongNumber && <UiInlineAlert tone={UiTone.Danger} live>{t('customer.error.wrongNumber')}</UiInlineAlert>}

          <UaePassButton to={RoutePath.UaePass} />
          <p className="flow-card__note">{t('customer.noUaePass')}</p>

          <div className="flow-divider" role="separator"><span>{t('customer.or')}</span></div>

          <div className="flow-card__legacy">
            <p className="flow-card__legacy-text">{t('customer.legacyQuestion')}</p>
            <UiButton fullWidth variant={UiButtonVariant.Secondary} icon={IconName.Mail} to={RoutePath.LocalAccount}>{t('customer.legacyButton')}</UiButton>
          </div>
        </section>

        <aside className="flow-card flow-guide" aria-labelledby="customer-which">
          <h2 id="customer-which" className="flow-guide__title">{t('customer.which')}</h2>
          <ol className="flow-guide__list">
            <li className="flow-guide__item">
              <span className="flow-guide__icon flow-guide__icon--primary" aria-hidden="true"><UiIcon name={IconName.Fingerprint} /></span>
              <span className="flow-guide__text">
                <strong>{t('customer.which.new')}</strong>
                <span>{t('customer.which.newText')}</span>
              </span>
            </li>
            <li className="flow-guide__item">
              <span className="flow-guide__icon" aria-hidden="true"><UiIcon name={IconName.Link} /></span>
              <span className="flow-guide__text">
                <strong>{t('tamm.entry')}</strong>
                <span>{t('tamm.entryText')}</span>
                <UiButton variant={UiButtonVariant.Secondary} icon={IconName.ArrowEnd} to={RoutePath.FromTamm}>{t('tamm.entryButton')}</UiButton>
              </span>
            </li>
            <li className="flow-guide__item">
              <span className="flow-guide__icon" aria-hidden="true"><UiIcon name={IconName.Key} /></span>
              <span className="flow-guide__text">
                <strong>{t('customer.which.legacy')}</strong>
                <span>{t('customer.which.legacyText')}</span>
              </span>
            </li>
            <li className="flow-guide__item">
              <span className="flow-guide__icon" aria-hidden="true"><UiIcon name={IconName.Building} /></span>
              <span className="flow-guide__text">
                <strong>{t('customer.which.staff')}</strong>
                <span>{t('customer.which.staffText')}</span>
              </span>
            </li>
          </ol>
        </aside>
      </div>
    </FlowFrame>
  );
}
