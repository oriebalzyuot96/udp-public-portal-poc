import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { prefersReducedMotion } from '../../../core/appearance/services/view-transition.service';
import { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonVariant } from '../../../shared/ui';
import { APPROVAL_SECONDS, PHONE_DONE_MS } from '../constants/sign-in-flow.constants';
import { PhoneScreen } from '../enums/phone-screen.enum';
import { SignInError } from '../enums/sign-in-error.enum';
import { UaePassStep } from '../enums/uae-pass-step.enum';
import { useCompleteSignIn } from '../hooks/use-complete-sign-in.hook';
import { useCountdown } from '../hooks/use-countdown.hook';
import { useUaePassAccounts } from '../hooks/use-uae-pass-accounts.hook';
import type { UaePassAccount } from '../interfaces/uae-pass-account.interface';
import { findUaePassAccount } from '../utils/find-uae-pass-account.util';
import { newNumberChallenge } from '../utils/number-challenge.util';
import { wait } from '../utils/wait.util';
import { TestAccounts } from './TestAccounts';
import { UaePassFrame } from './UaePassFrame';
import { UaePassIdentifyForm } from './UaePassIdentifyForm';
import { UaePassPhone } from './UaePassPhone';

const CANCELLED = `${RoutePath.CustomerSignIn}?error=${SignInError.Cancelled}`;
const TIMED_OUT = `${RoutePath.CustomerSignIn}?error=${SignInError.Timeout}`;
const WRONG_NUMBER = `${RoutePath.CustomerSignIn}?error=${SignInError.WrongNumber}`;

/**
 * A simulated identity provider page (UAE PASS, SRS-SS-IAMAUTH 5.3): the person types an Emirates ID,
 * email or phone, taps on the phone app the number this page shows (number matching), and agrees to share data. Then the session opens at ADAFSA. No password is ever asked for.
 */
export function UaePassPage() {
  const { t, local } = useI18n();
  const { data } = useAccessStore();
  const navigate = useNavigate();
  const complete = useCompleteSignIn();
  const accounts = useUaePassAccounts();

  const [step, setStep] = useState(UaePassStep.Identify);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState<UaePassAccount | null>(null);
  const [screen, setScreen] = useState(PhoneScreen.Request);
  const [challenge, setChallenge] = useState(newNumberChallenge);

  const cancel = useCallback(() => navigate(CANCELLED), [navigate]);
  const timeOut = useCallback(() => navigate(TIMED_OUT), [navigate]);
  const { left, restart: restartCountdown } = useCountdown(APPROVAL_SECONDS, step === UaePassStep.Approve && screen === PhoneScreen.Request, timeOut);

  // Send again: a new number and a fresh countdown.
  const restart = (): void => {
    setChallenge(newNumberChallenge());
    restartCountdown();
  };

  // The phone: the right number goes on to the consent screen; a wrong one refuses the request.
  const pickNumber = async (choice: number): Promise<void> => {
    if (choice === challenge.code) return setScreen(PhoneScreen.Consent);
    setScreen(PhoneScreen.Wrong);
    await wait(PHONE_DONE_MS * 2, prefersReducedMotion());
    navigate(WRONG_NUMBER);
  };

  const person = useMemo(() => (account ? data.people.find((p) => p.id === account.personId) : undefined), [account, data.people]);

  const identify = (event: FormEvent): void => {
    event.preventDefault();
    if (!typed.trim()) return setError(t('uaePass.identify.required'));
    const found = findUaePassAccount(accounts, typed);
    if (!found) return setError(t('uaePass.identify.notFound'));
    setError(null);
    setAccount(found);
    setChallenge(newNumberChallenge());
    setScreen(PhoneScreen.Request);
    setStep(UaePassStep.Approve);
  };

  const allow = async (): Promise<void> => {
    if (!account) return;
    setScreen(PhoneScreen.Done);
    await wait(PHONE_DONE_MS, prefersReducedMotion());
    complete(account.personId, `uae-pass ${account.userType}`, { via: IdentityProvider.UaePass, loa: account.userType });
  };

  return (
    <UaePassFrame title={t('uaePass.login.title')} backTo={RoutePath.CustomerSignIn}>
      {step === UaePassStep.Identify && <UaePassIdentifyForm value={typed} onChange={setTyped} error={error} onSubmit={identify} />}

      {step === UaePassStep.Approve && account && (
        <div className="uae__step">
          <h1 className="uae__title">{t('uaePass.approve.title')}</h1>
          <p className="uae__lead">{t('uaePass.approve.lead', { phone: `+${account.mobile.slice(0, 3)} ••• ${account.mobile.slice(-4)}` })}</p>
          <div className="uae__match" aria-live="polite">
            <span className="uae__match-label">{t('uaePass.approve.match')}</span>
            <span className="uae__match-code" dir="ltr">{challenge.code}</span>
          </div>
          <UaePassPhone
            personName={person ? local(person.name) : ''}
            screen={screen}
            seconds={left}
            choices={challenge.choices}
            onPick={(n) => void pickNumber(n)}
            onAllow={() => void allow()}
            onDecline={cancel}
          />
          <div className="uae__row">
            <UiButton variant={UiButtonVariant.Ghost} icon={IconName.Rotate} disabled={screen !== PhoneScreen.Request} onClick={restart}>{t('uaePass.approve.resend')}</UiButton>
            <UiButton variant={UiButtonVariant.Ghost} onClick={cancel}>{t('common.cancel')}</UiButton>
          </div>
        </div>
      )}

      {step === UaePassStep.Identify && (
        <div className="uae__tests">
          <TestAccounts
            title={t('flow.testAccounts')}
            lead={t('uaePass.test.lead')}
            accounts={accounts.map((a) => {
              const who = data.people.find((p) => p.id === a.personId);
              return {
                id: a.id,
                title: `${who ? local(who.name) : a.id} · ${local(a.label)}`,
                detail: a.emiratesId ?? a.email,
                avatar: who?.avatar,
                onPick: () => {
                  setTyped(a.emiratesId ?? a.email);
                  setError(null);
                },
              };
            })}
          />
        </div>
      )}
    </UaePassFrame>
  );
}
