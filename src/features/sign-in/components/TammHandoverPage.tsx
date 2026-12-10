import { AidLabel } from '../../layout/components/AidLabel';
import { AidKind } from '../../layout/enums/aid-kind.enum';
import { useEffect, useMemo, useState } from 'react';
import { prefersReducedMotion } from '../../../core/appearance/services/view-transition.service';
import { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useHttp } from '../../../core/http/providers/HttpProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { maskEmiratesId, IconName, UiIcon, UiTag } from '../../../shared/ui';
import { RETURN_STEP_MS } from '../constants/sign-in-flow.constants';
import { TAMM_LOGIN_URL, TAMM_MENTIONS } from '../constants/tamm-mentions.constants';
import { FlowLook } from '../enums/flow-look.enum';
import { ReturnStepState } from '../enums/return-step-state.enum';
import { SignInChannel } from '../enums/sign-in-channel.enum';
import { TammStep } from '../enums/tamm-step.enum';
import { useCompleteSignIn } from '../hooks/use-complete-sign-in.hook';
import { useUaePassAccounts } from '../hooks/use-uae-pass-accounts.hook';
import type { ClassifyResult } from '../interfaces/classify-result.interface';
import type { ReturnStep } from '../interfaces/return-step.interface';
import type { UaePassAccount } from '../interfaces/uae-pass-account.interface';
import { wait } from '../utils/wait.util';
import { FlowFrame } from './FlowFrame';
import { ReturnSteps } from './ReturnSteps';
import { TestAccounts } from './TestAccounts';

/**
 * A customer arriving from TAMM (SRS-SS-IAMAUTH 4.4, FR-CU-01, DR-06). TAMM is a channel, not an identity
 * provider: it hands the person over, UAE PASS recognises the session it already has (single sign-on, no new
 * approval), and UDP classifies and opens the session as for any UAE PASS sign-in. No TAMM token is used.
 */
export function TammHandoverPage() {
  const { t, local } = useI18n();
  const { client } = useHttp();
  const { data } = useAccessStore();
  const complete = useCompleteSignIn();
  const accounts = useUaePassAccounts();
  const [step, setStep] = useState(TammStep.Pick);
  const [account, setAccount] = useState<UaePassAccount | null>(null);
  const [steps, setSteps] = useState<ReturnStep[]>([]);
  const person = useMemo(() => (account ? data.people.find((p) => p.id === account.personId) : undefined), [account, data.people]);

  useEffect(() => {
    if (step !== TammStep.Return || !account) return undefined;
    let stopped = false;
    const reduced = prefersReducedMotion();
    const plan: ReturnStep[] = [
      { id: 'handover', label: t('tamm.return.handover'), detail: 'GET /portal?from=tamm · no TAMM token (DR-06)', state: ReturnStepState.Waiting },
      { id: 'sso', label: t('tamm.return.sso'), detail: `UAE PASS SSO · prompt=none · userType=${account.userType}`, state: ReturnStepState.Waiting },
      { id: 'token', label: t('uaePass.return.token'), detail: `userType=${account.userType} · ${account.emiratesId ? `idn=${maskEmiratesId(account.emiratesId)}` : `uuid=${account.unifiedNumber ?? '—'}`}`, state: ReturnStepState.Waiting },
      { id: 'classify', label: t('uaePass.return.classify'), state: ReturnStepState.Waiting },
      { id: 'session', label: t('uaePass.return.session'), detail: 'channel=tamm · idp=uaepass', state: ReturnStepState.Waiting },
    ];
    setSteps(plan);
    const mark = (id: string, state: ReturnStepState, detail?: string) =>
      setSteps((list) => list.map((s) => (s.id === id ? { ...s, state, detail: detail ?? s.detail } : s)));

    void (async () => {
      for (const s of plan) {
        if (stopped) return;
        mark(s.id, ReturnStepState.Running);
        await wait(RETURN_STEP_MS, reduced);
        if (s.id === 'classify') {
          try {
            const response = await client.post<ClassifyResult>(
              '/api/identity/classify',
              { idp: 'uaepass', userType: account.userType, idn: account.emiratesId ?? '', nationality: account.nationality, uuid: account.unifiedNumber ?? '' },
              { anonymous: true, silent: true },
            );
            mark(s.id, ReturnStepState.Done, `customer_type=${response.body.customer_type}${response.body.can_submit ? '' : ' · can_submit=false'}`);
          } catch {
            mark(s.id, ReturnStepState.Done, 'classification unavailable → retried at next sign-in');
          }
          continue;
        }
        mark(s.id, ReturnStepState.Done);
      }
      await wait(RETURN_STEP_MS, reduced);
      if (!stopped) complete(account.personId, `tamm → uae-pass ${account.userType}`, { via: IdentityProvider.UaePass, loa: account.userType, channel: SignInChannel.Tamm });
    })();
    return () => {
      stopped = true;
    };
    // The run starts once when the step becomes Return.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  return (
    <FlowFrame help={<p>{t('help.flow.tamm')}</p>} look={FlowLook.Adafsa} title={t('tamm.title')} back={{ to: RoutePath.CustomerSignIn, label: t('tamm.back') }}>
      <div className="flow-door">
        <AidLabel kind={AidKind.Proposal} />
        <section className="flow-card flow-card--hero" aria-labelledby="tamm-title">
          <div className="flow-card__head">
            <h1 id="tamm-title" className="flow-card__title">{t('tamm.title')}</h1>
            <p className="flow-card__lead">{t('tamm.lead')}</p>
          </div>

          <ol className="tamm-path" aria-label={t('tamm.pathLabel')}>
            <li className="tamm-path__item"><strong>TAMM</strong><span>{t('tamm.path.tamm')}</span></li>
            <li className="tamm-path__item tamm-path__item--key"><strong>UAE PASS</strong><span>{t('tamm.path.uaePass')}</span></li>
            <li className="tamm-path__item"><strong>UDP</strong><span>{t('tamm.path.udp')}</span></li>
          </ol>

          {step === TammStep.Pick && (
            <>
              <TestAccounts
                title={t('tamm.pick.title')}
                lead={t('tamm.pick.lead')}
                accounts={accounts.map((a) => {
                  const who = data.people.find((p) => p.id === a.personId);
                  return {
                    id: a.id,
                    title: `${who ? local(who.name) : a.id} · ${local(a.label)}`,
                    detail: a.emiratesId ?? a.email,
                    avatar: who?.avatar,
                    onPick: () => {
                      setAccount(a);
                      setStep(TammStep.Return);
                    },
                  };
                })}
              />
              <p className="flow-card__note">
                {t('tamm.real')}{' '}
                <a href={TAMM_LOGIN_URL} target="_blank" rel="noopener noreferrer" dir="ltr">tamm.abudhabi/en/login</a>
              </p>
            </>
          )}

          {step === TammStep.Return && account && (
            <div className="tamm-return">
              <h2 className="flow-card__title">{t('uaePass.return.title')}</h2>
              <p className="flow-card__lead">{t('tamm.return.lead', { name: person ? local(person.name) : '' })}</p>
              <ReturnSteps label={t('uaePass.return.title')} steps={steps} />
            </div>
          )}
        </section>

        <aside className="flow-card flow-guide" aria-labelledby="tamm-srs">
          <h2 id="tamm-srs" className="flow-guide__title">{t('tamm.srs.title')}</h2>
          <ol className="flow-guide__list">
            {TAMM_MENTIONS.map((m) => (
              <li key={m.ref} className="flow-guide__item">
                <span className="flow-guide__icon" aria-hidden="true"><UiIcon name={IconName.Clipboard} /></span>
                <span className="flow-guide__text">
                  <strong>{m.ref}</strong>
                  <span>{t(m.text)}</span>
                  <UiTag>{t('tamm.srs.page', { page: m.page })}</UiTag>
                </span>
              </li>
            ))}
          </ol>
          <h2 className="flow-guide__title">{t('tamm.not.title')}</h2>
          <ul className="tamm-not">
            <li><UiIcon name={IconName.XCircle} />{t('tamm.not.token')}</li>
            <li><UiIcon name={IconName.XCircle} />{t('tamm.not.decide')}</li>
          </ul>
        </aside>
      </div>
    </FlowFrame>
  );
}
