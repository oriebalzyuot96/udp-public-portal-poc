import { useCallback, useMemo, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { prefersReducedMotion } from '../../../core/appearance/services/view-transition.service';
import { AuditKind } from '../../../core/data/enums/audit-kind.enum';
import { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import { StoreAction } from '../../../core/data/enums/store-action.enum';
import { nowIso, useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { LEGACY_ACCOUNTS } from '../../../core/http/constants/mock-directory.constants';
import { useHttp } from '../../../core/http/providers/HttpProvider';
import { HttpError } from '../../../core/http/services/http-error';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { cx, IconName, UiButton, UiButtonType, UiButtonVariant, UiIcon, UiInlineAlert, UiInput, UiKeyValue, UiTone, useToast } from '../../../shared/ui';
import { APPROVAL_SECONDS, PHONE_DONE_MS } from '../constants/sign-in-flow.constants';
import { FlowLook } from '../enums/flow-look.enum';
import { LinkRefusal } from '../enums/link-refusal.enum';
import { LinkStep } from '../enums/link-step.enum';
import { PhoneScreen } from '../enums/phone-screen.enum';
import { useCountdown } from '../hooks/use-countdown.hook';
import { useUaePassAccounts } from '../hooks/use-uae-pass-accounts.hook';
import type { LinkResult } from '../interfaces/link-result.interface';
import type { UaePassAccount } from '../interfaces/uae-pass-account.interface';
import { signInMemory } from '../services/sign-in-memory.service';
import { findUaePassAccount } from '../utils/find-uae-pass-account.util';
import { newNumberChallenge } from '../utils/number-challenge.util';
import { wait } from '../utils/wait.util';
import { FlowFrame } from './FlowFrame';
import { TestAccounts } from './TestAccounts';
import { UaePassPhone } from './UaePassPhone';
import '../styles/uae-pass.scss';

/**
 * Linking an existing application account (FR-LOC-07, AC-22; FRS-UDP-UM V1.0 UC-15, UM-FR-065, UM-FR-066): the person
 * proves once that they hold it and verifies their UAE PASS identity; the former user name stays as an alias of its
 * application during the transition, and nothing is merged on an e-mail, a user name or a name. The person proves both identities in
 * one session, first the local account, then UAE PASS with number matching. The link is refused when the
 * two are not the same person. After linking: one udp_cid, the application kept, both sign-in methods work.
 */
export function LinkUaePassPage() {
  const { t, local } = useI18n();
  const { client } = useHttp();
  const { person } = useSession();
  const { data, dispatch } = useAccessStore();
  const { notify } = useToast();
  const navigate = useNavigate();
  const uaePassAccounts = useUaePassAccounts();

  // Proof 1: the session was opened with a local account.
  const legacy = person && person.provider === IdentityProvider.LocalAccount ? LEGACY_ACCOUNTS.find((a) => a.personId === person.id) : undefined;
  const alreadyLinked = person ? signInMemory.linkOf(person.id) : undefined;

  const [step, setStep] = useState(legacy ? LinkStep.Identify : LinkStep.Local);
  const [typed, setTyped] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [account, setAccount] = useState<UaePassAccount | null>(null);
  const [screen, setScreen] = useState(PhoneScreen.Request);
  const [challenge, setChallenge] = useState(newNumberChallenge);
  const [result, setResult] = useState<LinkResult | null>(null);
  const [refusal, setRefusal] = useState(LinkRefusal.Mismatch);

  const backToIdentify = useCallback((message: string) => {
    setStep(LinkStep.Identify);
    setError(message);
  }, []);
  const timeOut = useCallback(() => backToIdentify(t('customer.error.timeout')), [backToIdentify, t]);
  const { left, restart } = useCountdown(APPROVAL_SECONDS, step === LinkStep.Approve && screen === PhoneScreen.Request, timeOut);
  const uaePerson = useMemo(() => (account ? data.people.find((p) => p.id === account.personId) : undefined), [account, data.people]);

  const identify = (event: FormEvent): void => {
    event.preventDefault();
    if (!typed.trim()) return setError(t('uaePass.identify.required'));
    const found = findUaePassAccount(uaePassAccounts, typed);
    if (!found) return setError(t('uaePass.identify.notFound'));
    setError(null);
    setAccount(found);
    setChallenge(newNumberChallenge());
    setScreen(PhoneScreen.Request);
    setStep(LinkStep.Approve);
  };

  const pickNumber = async (choice: number): Promise<void> => {
    if (choice === challenge.code) return setScreen(PhoneScreen.Consent);
    setScreen(PhoneScreen.Wrong);
    await wait(PHONE_DONE_MS * 2, prefersReducedMotion());
    backToIdentify(t('customer.error.wrongNumber'));
  };

  const link = async (): Promise<void> => {
    if (!legacy || !account || !person) return;
    setScreen(PhoneScreen.Done);
    await wait(PHONE_DONE_MS, prefersReducedMotion());
    setStep(LinkStep.Linking);
    try {
      const response = await client.post<LinkResult>(
        '/api/legacy/link',
        { identifier: legacy.email, uaePassId: account.id, uaePassPersonId: account.personId, userType: account.userType, emiratesId: account.emiratesId ?? '' },
        { anonymous: true, silent: true },
      );
      signInMemory.link(person.id, account.userType);
      dispatch({ type: StoreAction.Audit, event: { at: nowIso(), kind: AuditKind.SignIn, actorId: person.id, subject: IdentityProvider.UaePass, detail: `UAE PASS linked (${response.body.audit})` } });
      setResult(response.body);
      setStep(LinkStep.Linked);
      notify(t('link.linked.toast'), UiTone.Success);
    } catch (e) {
      const httpError = HttpError.from(e);
      setRefusal(httpError.code === 'identity_mismatch' ? LinkRefusal.Mismatch : httpError.code === 'upgrade_required' ? LinkRefusal.NotVerified : LinkRefusal.Unavailable);
      dispatch({ type: StoreAction.Audit, event: { at: nowIso(), kind: AuditKind.SignIn, actorId: person.id, subject: IdentityProvider.UaePass, detail: `UAE PASS link refused (${httpError.code})` } });
      setStep(LinkStep.Refused);
    }
  };

  const proofs = [
    { id: 'local', done: Boolean(legacy), text: legacy ? t('link.proof.localDone', { app: legacy.app }) : t('link.proof.local') },
    { id: 'uae', done: step === LinkStep.Linked, text: account && step !== LinkStep.Identify ? t('link.proof.uaePassWith', { level: account.userType }) : t('link.proof.uaePass') },
  ];

  const refusalText = {
    [LinkRefusal.Mismatch]: t('link.refused.mismatch'),
    [LinkRefusal.NotVerified]: t('link.refused.notVerified'),
    [LinkRefusal.Unavailable]: t('account.error.offline'),
  }[refusal];

  return (
    <FlowFrame help={<p>{t('help.flow.link')}</p>} look={FlowLook.Adafsa} title={t('link.title')} back={{ to: person ? RoutePath.LocalApp : RoutePath.CustomerSignIn, label: t(person ? 'link.backToPortal' : 'account.back') }}>
      <div className="flow-door flow-door--form">
        <section className="flow-card flow-card--hero" aria-labelledby="link-title">
          <img className="flow-card__logo" src={`${import.meta.env.BASE_URL}brand/adafsa-logo.png`} alt={t('app.org')} />
          <div className="flow-card__head">
            <h1 id="link-title" className="flow-card__title">{t(step === LinkStep.Linked ? 'link.linked.title' : step === LinkStep.Refused ? 'link.refused.title' : 'link.title')}</h1>
            {step !== LinkStep.Linked && step !== LinkStep.Refused && <p className="flow-card__lead">{t('link.lead')}</p>}
          </div>

          {step !== LinkStep.Refused && (
            <ul className="flow-proof" aria-label={t('link.proof.label')}>
              {proofs.map((p) => (
                <li key={p.id} className={cx('flow-proof__item', !p.done && 'is-waiting')}>
                  <UiIcon name={p.done ? IconName.CheckCircle : IconName.Clock} />
                  <span>{p.text}</span>
                </li>
              ))}
            </ul>
          )}

          {alreadyLinked && step === LinkStep.Identify && <UiInlineAlert tone={UiTone.Success}>{t('link.already', { level: alreadyLinked })}</UiInlineAlert>}

          {step === LinkStep.Local && (
            <div className="flow-card__form">
              <UiInlineAlert>{t(person ? 'link.local.notLocal' : 'link.local.text')}</UiInlineAlert>
              {!person && (
                <UiButton fullWidth icon={IconName.Key} onClick={() => navigate(RoutePath.LocalAccount, { state: { next: 'link' } })}>{t('link.local.signIn')}</UiButton>
              )}
            </div>
          )}

          {step === LinkStep.Identify && (
            <form className="flow-card__form" onSubmit={identify} noValidate>
              <UiInput label={t('uaePass.identify.label')} placeholder={t('ph.uaePassIdentify')} hint={t('uaePass.identify.hint')} dir="ltr" autoComplete="username" value={typed} onChange={setTyped} error={error} autoFocus />
              <UiButton fullWidth type={UiButtonType.Submit} icon={IconName.Fingerprint}>{t('link.identify.submit')}</UiButton>
              <p className="flow-card__note">{t('link.identify.note')}</p>
            </form>
          )}

          {step === LinkStep.Approve && account && (
            <div className="flow-card__form">
              <p className="flow-card__lead">{t('uaePass.approve.lead', { phone: `+${account.mobile.slice(0, 3)} ••• ${account.mobile.slice(-4)}` })}</p>
              <div className="uae__match" aria-live="polite">
                <span className="uae__match-label">{t('uaePass.approve.match')}</span>
                <span className="uae__match-code" dir="ltr">{challenge.code}</span>
              </div>
              <UaePassPhone
                personName={uaePerson ? local(uaePerson.name) : ''}
                screen={screen}
                seconds={left}
                choices={challenge.choices}
                onPick={(n) => void pickNumber(n)}
                onAllow={() => void link()}
                onDecline={() => backToIdentify(t('customer.error.cancelled'))}
              />
              <div className="otp-links">
                <UiButton variant={UiButtonVariant.Ghost} icon={IconName.Rotate} disabled={screen !== PhoneScreen.Request} onClick={() => { setChallenge(newNumberChallenge()); restart(); }}>{t('uaePass.approve.resend')}</UiButton>
                <UiButton variant={UiButtonVariant.Ghost} onClick={() => backToIdentify('')}>{t('common.cancel')}</UiButton>
              </div>
            </div>
          )}

          {step === LinkStep.Linking && <UiInlineAlert live>{t('link.linking')}</UiInlineAlert>}

          {step === LinkStep.Linked && result && (
            <div className="flow-card__moved">
              <span className="flow-card__success" aria-hidden="true"><UiIcon name={IconName.Link} /></span>
              <p className="flow-card__lead">{t('link.linked.text')}</p>
              <UiKeyValue
                items={[
                  { id: 'cid', label: t('link.linked.account'), value: <span dir="ltr">{result.udp_cid}</span> },
                  { id: 'alias', label: t('link.linked.alias'), value: legacy ? t('myData.alias.value', { name: legacy.username ?? legacy.email, app: legacy.app }) : '—' },
                  { id: 'apps', label: t('link.linked.apps'), value: result.udp_apps.join(t('common.listSeparator')) },
                  { id: 'local', label: t('link.linked.methodLocal'), value: t('link.linked.loaLocal') },
                  { id: 'uae', label: t('link.linked.methodUaePass'), value: t('link.linked.loaUaePass', { level: result.loa['uae-pass'] ?? '' }) },
                ]}
              />
              <p className="flow-card__lead u-muted">{t('link.linked.rules')}</p>
              <UiButton fullWidth to={RoutePath.LocalApp}>{t('account.moved.continue')}</UiButton>
              <UiButton fullWidth variant={UiButtonVariant.Ghost} icon={IconName.Fingerprint} to={RoutePath.UaePass}>{t('link.linked.tryUaePass')}</UiButton>
            </div>
          )}

          {step === LinkStep.Refused && (
            <div className="flow-card__moved">
              <span className="flow-card__warn flow-card__warn--danger" aria-hidden="true"><UiIcon name={IconName.XCircle} /></span>
              <p className="flow-card__lead" role="alert">{refusalText}</p>
              <UiButton fullWidth onClick={() => { setTyped(''); backToIdentify(''); }}>{t('link.refused.again')}</UiButton>
              <UiButton fullWidth variant={UiButtonVariant.Ghost} to={RoutePath.LocalApp}>{t('link.backToPortal')}</UiButton>
            </div>
          )}
        </section>

        {step === LinkStep.Identify && (
          <TestAccounts
            title={t('flow.testAccounts')}
            lead={t('link.test.lead')}
            accounts={uaePassAccounts.map((a) => {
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
        )}
      </div>
    </FlowFrame>
  );
}
