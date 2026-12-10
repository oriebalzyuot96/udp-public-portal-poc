import { Language } from '../../../core/appearance/enums/language.enum';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { IconName, UiButton, UiButtonVariant, UiDialog, UiDialogPlacement, UiTone, useToast } from '../../../shared/ui';
import { PortalPrompt } from '../enums/portal-prompt.enum';
import type { PortalPromptDialogProps } from '../interfaces/portal-prompt-dialog-props.interface';

const TITLE: Record<PortalPrompt, TranslationKey> = {
  [PortalPrompt.Upgrade]: 'upgrade.title',
  [PortalPrompt.Link]: 'upgrade.link.title',
  [PortalPrompt.NotThisApp]: 'upgrade.notThisApp.title',
  [PortalPrompt.UseUaePass]: 'upgrade.useUaePass.title',
};
const TEXT: Record<PortalPrompt, TranslationKey> = {
  [PortalPrompt.Upgrade]: 'upgrade.text',
  [PortalPrompt.Link]: 'upgrade.link.text',
  [PortalPrompt.NotThisApp]: 'upgrade.notThisApp.text',
  [PortalPrompt.UseUaePass]: 'upgrade.useUaePass.text',
};

/**
 * Why an action is not available and what to do: upgrade UAE PASS (SOP1), link UAE PASS (local account),
 * or sign in with UAE PASS (linked local account). Plain words, no codes (AS-DEC-15, NFR-12).
 */
export function PortalPromptDialog({ prompt, app, onClose }: PortalPromptDialogProps) {
  const { t, lang } = useI18n();
  const { notify } = useToast();
  const other = lang === Language.English ? Language.Arabic : Language.English;
  const params = { app: app ?? '' };

  const footer =
    prompt === PortalPrompt.Upgrade ? (
      <>
        <UiButton variant={UiButtonVariant.Ghost} onClick={onClose}>{t('common.close')}</UiButton>
        <UiButton icon={IconName.Edit} onClick={() => { notify(t('upgrade.draftSaved'), UiTone.Success); onClose(); }}>{t('upgrade.saveDraft')}</UiButton>
      </>
    ) : prompt === PortalPrompt.UseUaePass ? (
      <>
        <UiButton variant={UiButtonVariant.Ghost} onClick={onClose}>{t('common.close')}</UiButton>
        <UiButton icon={IconName.Fingerprint} to={RoutePath.UaePass}>{t('upgrade.useUaePass.button')}</UiButton>
      </>
    ) : (
      <>
        <UiButton variant={UiButtonVariant.Ghost} onClick={onClose}>{t('common.close')}</UiButton>
        <UiButton icon={IconName.Link} to={RoutePath.LinkUaePass}>{t('upgrade.link.button')}</UiButton>
      </>
    );

  return (
    <UiDialog open={prompt !== null} onClose={onClose} placement={UiDialogPlacement.Center} title={prompt ? t(TITLE[prompt], params) : ''} footer={footer}>
      {prompt && (
        <div className="portal-prompt">
          <p>{t(TEXT[prompt], params)}</p>
          {prompt === PortalPrompt.Upgrade && (
            <>
              <p>{t('upgrade.how')}</p>
              {/* The same explanation in the other language (AC-09: Arabic and English). The keys hold the other language’s text. */}
              <section className="portal-prompt__other" lang={other} dir={other === Language.Arabic ? 'rtl' : 'ltr'} aria-label={t('upgrade.other.label')}>
                <h3 className="portal-prompt__other-title">{t('upgrade.other.title')}</h3>
                <p>{t('upgrade.other.text')}</p>
                <p>{t('upgrade.other.how')}</p>
              </section>
            </>
          )}
        </div>
      )}
    </UiDialog>
  );
}
