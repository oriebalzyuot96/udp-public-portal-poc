import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { IconName, UiButton, UiButtonVariant, UiIcon, UiItemButton } from '../../../shared/ui';
import { CONSENT_FIELDS } from '../constants/sign-in-flow.constants';
import { PhoneScreen } from '../enums/phone-screen.enum';
import type { UaePassPhoneProps } from '../interfaces/uae-pass-phone-props.interface';

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

/**
 * A drawing of the person's phone with the identity app. Number matching, as in authenticator apps: the
 * person taps the number the browser shows (so a request someone else started cannot be approved by
 * mistake), then agrees to share data.
 */
export function UaePassPhone({ personName, screen, seconds, choices, onPick, onAllow, onDecline, texts }: UaePassPhoneProps) {
  const { t } = useI18n();
  return (
    <figure className="phone" aria-label={texts?.label ?? t('uaePass.phone.label')}>
      <div className="phone__screen">
        <div className="phone__status" aria-hidden="true"><span>9:41</span><span>●●● ▮</span></div>
        <div className="phone__app">
          <UiIcon name={texts?.icon ?? IconName.Fingerprint} />
          <span>{texts?.app ?? t('uaePass.phone.app')}</span>
        </div>

        {screen === PhoneScreen.Request && (
          <div className="phone__body">
            <p className="phone__eyebrow">{texts?.request ?? t('uaePass.phone.request')}</p>
            <p className="phone__title">{texts?.requestTitle ?? t('uaePass.phone.requestTitle')}</p>
            <p className="phone__text">{texts?.requestText ?? t('uaePass.phone.requestText', { name: personName })}</p>
            <p className="phone__timer"><UiIcon name={IconName.Clock} /> <span dir="ltr">{clock(seconds)}</span></p>
            <p className="phone__ask" id="phone-match">{t('uaePass.phone.match')}</p>
            <div className="phone__numbers" role="group" aria-labelledby="phone-match">
              {choices.map((n) => (
                <UiItemButton key={n} className="phone__number" onClick={() => onPick(n)}>
                  <span dir="ltr">{n}</span>
                </UiItemButton>
              ))}
            </div>
            <div className="phone__actions">
              <UiButton fullWidth variant={UiButtonVariant.Ghost} onClick={onDecline}>{t('uaePass.phone.decline')}</UiButton>
            </div>
          </div>
        )}

        {screen === PhoneScreen.Consent && (
          <div className="phone__body">
            <p className="phone__eyebrow">{t('uaePass.consent.eyebrow')}</p>
            <p className="phone__title">{t('uaePass.consent.title')}</p>
            <ul className="phone__consent">
              {CONSENT_FIELDS.map((f) => <li key={f.label}><UiIcon name={IconName.Check} /><span><span>{t(f.label)}</span><span className="phone__purpose">{t(f.purpose)}</span></span></li>)}
            </ul>
            <div className="phone__actions">
              <UiButton fullWidth onClick={onAllow}>{t('uaePass.consent.allow')}</UiButton>
              <UiButton fullWidth variant={UiButtonVariant.Ghost} onClick={onDecline}>{t('uaePass.consent.deny')}</UiButton>
            </div>
          </div>
        )}

        {screen === PhoneScreen.Wrong && (
          <div className="phone__body phone__body--done">
            <span className="phone__wrong" aria-hidden="true"><UiIcon name={IconName.XCircle} /></span>
            <p className="phone__title">{t('uaePass.phone.wrong')}</p>
            <p className="phone__text">{t('uaePass.phone.wrongText')}</p>
          </div>
        )}

        {screen === PhoneScreen.Done && (
          <div className="phone__body phone__body--done">
            <span className="phone__done" aria-hidden="true"><UiIcon name={IconName.CheckCircle} /></span>
            <p className="phone__title">{t('uaePass.phone.done')}</p>
            <p className="phone__text">{t('uaePass.phone.doneText')}</p>
          </div>
        )}
      </div>
    </figure>
  );
}
