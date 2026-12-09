import { Link, useLocation } from 'react-router';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import type { TranslationKey } from '../../../core/i18n/types/translation-key.type';
import { ROUTES } from '../../../core/routes/constants/routes.constants';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';

/** The first crumb: the part of UDP the page belongs to, as the wireframes start ("Access Management › …"). */
const AREA_CRUMB: { prefix: string; label: TranslationKey; to: RoutePath }[] = [
  { prefix: '/portal', label: 'crumb.portal', to: RoutePath.Portal },
];

/**
 * Where the page sits, as in the grey bar of the SRS-SS-AUTHZ Appendix B wireframes: the area, the menu page a detail
 * page belongs to, then the page itself (not a link: it is where you are).
 */
export function PageBreadcrumb({ title }: { title: string }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const area = AREA_CRUMB.find((a) => pathname === a.prefix || pathname.startsWith(`${a.prefix}/`));
  // The menu page this page sits under: the longest menu path that starts the current path.
  const parent = ROUTES.filter((r) => r.nav && r.path !== area?.to && pathname !== r.path && pathname.startsWith(`${r.path}/`)).sort((a, b) => b.path.length - a.path.length)[0];
  const crumbs: { label: string; to?: string }[] = [];
  if (area) crumbs.push({ label: t(area.label), to: pathname === area.to ? undefined : area.to });
  if (parent?.nav) crumbs.push({ label: t(parent.nav.label), to: parent.path });
  if (!area || pathname !== area.to) crumbs.push({ label: title });
  return (
    <nav className="ui-breadcrumb" aria-label={t('crumb.label')}>
      <ol className="ui-breadcrumb__list">
        {crumbs.map((c) => (
          <li key={`${c.label}-${c.to ?? 'here'}`} className="ui-breadcrumb__item">
            {c.to ? <Link className="ui-breadcrumb__link" to={c.to}>{c.label}</Link> : <span className="ui-breadcrumb__current" aria-current="page">{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
