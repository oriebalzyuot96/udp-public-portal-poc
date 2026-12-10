import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import { Assurance } from '../../../core/data/enums/assurance.enum';
import { HttpError } from '../../../core/http/services/http-error';
import { useHttp } from '../../../core/http/providers/HttpProvider';
import { LEGACY_ACCOUNTS, MAX_PASSWORD_ATTEMPTS } from '../../../core/http/constants/mock-directory.constants';
import type { OtpChannel } from '../../../core/http/enums/otp-channel.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonType, UiButtonVariant, UiIcon, UiInlineAlert, UiInput, UiPasswordField, UiTone, useToast } from '../../../shared/ui';
import { AccountStep } from '../enums/account-step.enum';
import { FlowLook } from '../enums/flow-look.enum';
import { LockedReason } from '../enums/locked-reason.enum';
import { useCompleteSignIn } from '../hooks/use-complete-sign-in.hook';
import type { LegacySignInResult } from '../interfaces/legacy-sign-in-result.interface';
import type { OtpChannelOption } from '../interfaces/otp-channel-option.interface';
import type { OtpSent } from '../interfaces/otp-sent.interface';
import type { SignInRouteState } from '../interfaces/sign-in-route-state.interface';
import type { PasswordCheckResult } from '../interfaces/password-check-result.interface';
import { FlowFrame } from './FlowFrame';
import { OtpChannelChoice } from './OtpChannelChoice';
import { OtpCodeStep } from './OtpCodeStep';
import { TestAccounts } from './TestAccounts';
import { UaePassButton } from './UaePassButton';

/**
 * Sign-in for people who already had an account in one of the legacy public applications (SRS-SS-IAMAUTH
 * 5.14, FRS-UDP-UM V1.0 UC-15): username, e-mail or mobile and the current password, then a one-time code by e-mail
 * or SMS. The first successful sign-in moves the password to External ID. Wrong passwords are counted;
 * after the allowed attempts the person resets with a one-time code (AC-23).
 */
export function LocalAccountPage() {
  const { t, local } = useI18n();
  const { client } = useHttp();
  const { data } = useAccessStore();
  const { notify } = useToast();
  const navigate = useNavigate();
  const incoming = (useLocation().state ?? {}) as SignInRouteState;
  const complete = useCompleteSignIn();

  const [step, setStep] = useState(AccountStep.SignIn);
  const [identifier, setIdentifier] = useState(incoming.identifier ?? '');
  const [password, setPassword] = useState('');
  const [channels, setChannels] = useState<OtpChannelOption[]>([]);
  const [channel, setChannel] = useState<OtpChannel | null>(null);
  const [sent, setSent] = useState<OtpSent | null>(null);
  const [code, setCode] = useState('');
  const [lockedReason, setLockedReason] = useState(LockedReason.Attempts);
  const [errors, setErrors] = useState<Partial<Record<'identifier' | 'password' | 'code' | 'form', string>>>({});
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<LegacySignInResult | null>(null);
  const reveal = { show: t('account.showPassword'), hide: t('account.hidePassword') };
  const id = identifier.trim();

  const finish = (r: LegacySignInResult): void =>
    complete(r.person_id, r.first_time ? 'local-account + one-time code, password moved' : 'local-account + one-time code', {
      to: incoming.next === 'link' ? RoutePath.LinkUaePass : undefined,
      via: IdentityProvider.LocalAccount,
      loa: Assurance.Local,
    });

  const toReset = (): void => {
    navigate(RoutePath.ForgotPassword, { state: { identifier: id } });
  };

  const signIn = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!id) next.identifier = t('account.error.identifier');
    if (!password) next.password = t('account.error.password');
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      const response = await client.post<PasswordCheckResult>('/api/legacy/sign-in', { identifier: id, password }, { anonymous: true, silent: true });
      setChannels(response.body.channels);
      setChannel(response.body.channels[0]?.channel ?? null);
      setSent(null);
      setCode('');
      setStep(AccountStep.Otp);
    } catch (e) {
      const error = HttpError.from(e);
      const left = (error.response?.body as { attempts_left?: number } | null)?.attempts_left;
      if (error.code === 'attempts_exceeded') {
        setLockedReason(LockedReason.Attempts);
        setStep(AccountStep.Locked);
      } else if (error.code === 'reset_required') {
        setLockedReason(LockedReason.NoPassword);
        setStep(AccountStep.Locked);
      } else if (error.status === 0) setErrors({ form: t('account.error.offline') });
      else if (typeof left === 'number') setErrors({ form: t(left === 1 ? 'account.error.wrongLastTry' : 'account.error.wrongLeft', { count: String(left) }) });
      else setErrors({ form: t('account.error.wrongAny') });
      setPassword('');
    } finally {
      setBusy(false);
    }
  };

  const send = async (again: boolean): Promise<void> => {
    if (!channel) return;
    setBusy(true);
    try {
      const response = await client.post<OtpSent>('/api/legacy/otp/send', { identifier: id, channel, purpose: 'sign-in' }, { anonymous: true, silent: true });
      setSent(response.body);
      setErrors({});
      if (again) notify(t('account.otp.resent', { destination: response.body.destination }), UiTone.Success);
    } catch {
      setErrors({ form: t('account.error.offline') });
    } finally {
      setBusy(false);
    }
  };

  const verify = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    if (code.length !== 6) return setErrors({ code: t('account.error.codeFormat') });
    setBusy(true);
    try {
      const response = await client.post<LegacySignInResult>('/api/legacy/otp/verify', { identifier: id, code }, { anonymous: true, silent: true });
      if (response.body.first_time) {
        setResult(response.body);
        setStep(AccountStep.Moved);
      } else finish(response.body);
    } catch (e) {
      const error = HttpError.from(e);
      setErrors(error.code === 'invalid_code' ? { code: t('account.error.code') } : { form: t('account.error.offline') });
    } finally {
      setBusy(false);
    }
  };

  return (
    <FlowFrame help={<p>{t('help.flow.local')}</p>} look={FlowLook.Adafsa} title={t('account.title')} back={{ to: RoutePath.CustomerSignIn, label: t('account.back') }}>
      <div className="flow-door flow-door--form">
        <section className="flow-card flow-card--hero" aria-labelledby="account-title">
          <img className="flow-card__logo" src={`${import.meta.env.BASE_URL}brand/adafsa-logo.png`} alt={t('app.org')} />

          {step === AccountStep.SignIn && (
            <form className="flow-card__form" onSubmit={(e) => void signIn(e)} noValidate>
              <div className="flow-card__head">
                <h1 id="account-title" className="flow-card__title">{t('account.title')}</h1>
                <p className="flow-card__lead">{t('account.lead')}</p>
              </div>
              {incoming.next === 'link' && <UiInlineAlert icon={IconName.Link}>{t('link.signInFirst')}</UiInlineAlert>}
              {errors.form && <UiInlineAlert tone={UiTone.Danger} live>{errors.form}</UiInlineAlert>}
              <UiInput label={t('account.identifier')} placeholder={t('ph.identifier')} hint={t('account.identifierHint')} autoComplete="username" dir="ltr" value={identifier} onChange={setIdentifier} error={errors.identifier} autoFocus />
              <UiPasswordField label={t('account.password')} placeholder={t('ph.password')} autoComplete="current-password" value={password} onChange={setPassword} error={errors.password} revealLabel={reveal} capsLockLabel={t('account.capsLock')} />
              <div className="otp-links otp-links--end">
                <UiButton variant={UiButtonVariant.Ghost} icon={IconName.Key} onClick={toReset}>{t('account.forgot')}</UiButton>
              </div>
              <UiButton fullWidth type={UiButtonType.Submit} disabled={busy}>{busy ? t('account.checking') : t('account.next')}</UiButton>
              <p className="flow-card__note">{t('account.attemptsNote', { count: String(MAX_PASSWORD_ATTEMPTS) })}</p>
              <UiInlineAlert>{t('account.newUser')}</UiInlineAlert>
              <UaePassButton to={RoutePath.UaePass} />
            </form>
          )}

          {step === AccountStep.Otp && (
            <form className="flow-card__form" onSubmit={(e) => void verify(e)} noValidate>
              <div className="flow-card__head">
                <h1 id="account-title" className="flow-card__title">{t('account.otp.title')}</h1>
                <p className="flow-card__lead">{t('account.otp.lead')}</p>
              </div>
              {errors.form && <UiInlineAlert tone={UiTone.Danger} live>{errors.form}</UiInlineAlert>}
              {!sent ? (
                <>
                  <OtpChannelChoice channels={channels} value={channel} onChange={setChannel} />
                  <UiButton fullWidth icon={IconName.Send} disabled={busy || !channel} onClick={() => void send(false)}>{t('account.otp.send')}</UiButton>
                </>
              ) : (
                <>
                  <OtpCodeStep
                    destination={sent.destination}
                    simulatedCode={sent.simulatedCode}
                    value={code}
                    onChange={setCode}
                    error={errors.code}
                    busy={busy}
                    onResend={() => void send(true)}
                    onOtherChannel={channels.length > 1 ? () => { setSent(null); setCode(''); setErrors({}); } : undefined}
                  />
                  <UiButton fullWidth type={UiButtonType.Submit} disabled={busy}>{busy ? t('account.checking') : t('account.otp.verify')}</UiButton>
                </>
              )}
              <UiButton fullWidth variant={UiButtonVariant.Ghost} onClick={() => { setStep(AccountStep.SignIn); setErrors({}); }}>{t('account.reset.back')}</UiButton>
            </form>
          )}

          {step === AccountStep.Locked && (
            <div className="flow-card__moved">
              <span className="flow-card__warn" aria-hidden="true"><UiIcon name={IconName.Lock} /></span>
              <h1 id="account-title" className="flow-card__title">{t(lockedReason === LockedReason.Attempts ? 'account.locked.title' : 'account.noPassword.title')}</h1>
              <p className="flow-card__lead">
                {lockedReason === LockedReason.Attempts ? t('account.locked.text', { count: String(MAX_PASSWORD_ATTEMPTS) }) : t('account.noPassword.text')}
              </p>
              <UiButton fullWidth icon={IconName.Key} onClick={toReset}>{t('account.locked.reset')}</UiButton>
              <UiButton fullWidth variant={UiButtonVariant.Ghost} onClick={() => { setStep(AccountStep.SignIn); setErrors({}); }}>{t('account.reset.back')}</UiButton>
            </div>
          )}

          {step === AccountStep.Moved && result && (
            <div className="flow-card__moved">
              <span className="flow-card__success" aria-hidden="true"><UiIcon name={IconName.CheckCircle} /></span>
              <h1 id="account-title" className="flow-card__title">{t('account.moved.title')}</h1>
              <p className="flow-card__lead">{t('account.moved.text', { app: result.app ?? '' })}</p>
              <UiButton fullWidth onClick={() => finish(result)}>{t('account.moved.continue')}</UiButton>
            </div>
          )}
        </section>

        {step === AccountStep.SignIn && (
          <TestAccounts
            title={t('flow.testAccounts')}
            lead={t('account.test.leadAny')}
            accounts={LEGACY_ACCOUNTS.map((a, i) => {
              const who = data.people.find((p) => p.id === a.personId);
              // Each test account fills a different kind of identifier, to show all three work (FR-LOC-02).
              const typed = i === 0 ? (a.username ?? a.email) : i === 1 && a.mobile ? `0${a.mobile.slice(3)}` : a.email;
              return {
                id: a.email,
                title: `${who ? local(who.name) : a.email} · ${a.app}`,
                detail: a.password ? `${typed} · ${a.password}` : `${typed} · ${t('account.test.reset')}`,
                avatar: who?.avatar,
                onPick: () => {
                  setIdentifier(typed);
                  setPassword(a.password ?? 'anything');
                  setErrors({});
                },
              };
            })}
          />
        )}
      </div>
    </FlowFrame>
  );
}
