import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonVariant } from '../../../shared/ui';
import { Page } from '../../layout/components/Page';
import { PageWidth } from '../../layout/enums/page-width.enum';
import '../styles/sign-in.scss';
import { UaePassButton } from './UaePassButton';

/**
 * The way in to the public portal (SRS-SS-IAMAUTH 5.14, FRS-UDP-UM V1.0 UC-02, UC-15, UC-16): UAE PASS, or, only during
 * the transition, the approved alternative route of an existing application account; and a public read open without sign-in.
 * Staff use the private portal.
 */
export function SignInPage() {
  const { t } = useI18n();
  const steps = [t('signIn.hero.step1'), t('signIn.hero.step2'), t('signIn.hero.step3'), t('signIn.hero.step4')];

  return (
    <Page title={t('signIn.title')} lead={t('signIn.lead')} source="SRS-SS-IAMAUTH 1.2" width={PageWidth.Wide}>
      <section className="sign-in-hero" aria-labelledby="sign-in-hero-title">
        <div className="sign-in-hero__main">
          <h2 id="sign-in-hero-title" className="sign-in-hero__title">{t('signIn.hero.title')}</h2>
          <p className="sign-in-hero__lead">{t('signIn.hero.lead')}</p>
          <div className="sign-in-hero__actions">
            <UaePassButton to={RoutePath.CustomerSignIn} />
            <UiButton variant={UiButtonVariant.Secondary} icon={IconName.Key} to={RoutePath.LocalAccount}>{t('signIn.hero.legacy')}</UiButton>
          </div>
          <p className="sign-in-hero__public">
            <UiButton variant={UiButtonVariant.Ghost} icon={IconName.Globe} to={RoutePath.PublicZadna}>{t('signIn.hero.public')}</UiButton>
          </p>
        </div>
        <div className="sign-in-hero__aside">
          <h3 className="sign-in-hero__aside-title">{t('signIn.hero.stepsLabel')}</h3>
          <ol className="sign-in-hero__steps">
            {steps.map((step, i) => (
              <li key={step}>
                <span aria-hidden="true">{i + 1}</span>
                {step}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </Page>
  );
}
