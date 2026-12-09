import type { ReactNode } from 'react';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { AidLabel } from './AidLabel';
import { AidKind } from '../enums/aid-kind.enum';
import { PageBreadcrumb } from './PageBreadcrumb';
import { cx, UiHelp, UiPageHeader } from '../../../shared/ui';
import { localizeSource } from '../utils/localize-source.util';
import '../styles/page.scss';
import { PageWidth } from '../enums/page-width.enum';
import type { PageProps } from '../interfaces/page-props.interface';
import type { PageSplitProps } from '../interfaces/page-split-props.interface';

/** Every page: its gutter, its width and its one h1. */
export function Page({ title, lead, source, actions, help, helpRefs, width = PageWidth.Wide, aid, children }: PageProps) {
  const { t, local } = useI18n();
  const { person } = useSession();
  // The right end of the wireframe bar: "Fatima Al Ketbi, domain administrator" (B-02); a customer shows their type.
  const who = person ? `${local(person.name)}${t('common.listSeparator')}${local(person.title)}` : undefined;
  const reference = source ? localizeSource(source, t) : undefined;
  // Every page has help, closed by default: the page's own text, or its purpose and the requirement it follows.
  const helpButton = (
    <UiHelp title={t('help.title')} label={t('help.open', { page: title })} subtitle={title} refs={helpRefs}>
      {help ?? (lead ? <p>{lead}</p> : null)}
      {reference && (
        <p className="page__help-source">
          <AidLabel kind={AidKind.Reviewer} />
          <strong>{t('help.source')}</strong> <span dir="ltr">{reference}</span>
        </p>
      )}
    </UiHelp>
  );
  return (
    <div className={cx('page', `page--${width}`)}>
      <UiPageHeader title={title} lead={lead} actions={actions} help={helpButton} documentTitleSuffix={t('app.name')} breadcrumb={<PageBreadcrumb title={title} />} who={who} />
      {aid && <AidLabel kind={aid} />}
      {children}
    </div>
  );
}

/** Two columns from desktop up: a narrow side and the main content. */
export function PageSplit({ mainFirstOnPhone, children }: PageSplitProps) {
  return <div className={cx('page-split', mainFirstOnPhone && 'page-split--main-first')}>{children}</div>;
}

/** Cards that fill as many columns as fit. */
export function PageGrid({ children, label }: { children: ReactNode; label?: string }) {
  return <ul className="page-grid" aria-label={label}>{children}</ul>;
}
