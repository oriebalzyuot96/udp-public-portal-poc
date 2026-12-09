import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router';
import { useScrolled } from '../hooks/use-scrolled.hook';
import { StorageKey } from '../../../core/appearance/enums/storage-key.enum';
import { storage } from '../../../core/appearance/services/storage.service';
import { useAppearance } from '../../../core/appearance/providers/AppearanceProvider';
import { Language } from '../../../core/appearance/enums/language.enum';
import { ResolvedTheme } from '../../../core/appearance/enums/resolved-theme.enum';
import { ThemePreference } from '../../../core/appearance/enums/theme-preference.enum';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { useI18n } from '../../../core/i18n/providers/I18nProvider';
import { enabledRoutes } from '../../../core/routes/constants/routes.constants';
import { UserTypeEnum } from '../../../core/authz/enums/user-type.enum';
import { RouteArea } from '../../../core/routes/enums/route-area.enum';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import type { AppRoute } from '../../../core/routes/interfaces/app-route.interface';
import { useSession } from '../../../core/session/providers/SessionProvider';
import { cx, IconName, UiAvatar, UiAvatarSize, UiConfirmDialog, UiConfirmTone, UiSwalVariant, UiDialog, UiDialogPlacement, UiIcon, UiIconButton, UiItemButton } from '../../../shared/ui';
import { AppearancePanel } from './AppearancePanel';
import { ActingForSwitcher } from '../../portal/components/ActingForSwitcher';
import '../styles/shell.scss';

function NavList({ routes, onNavigate, collapsed = false }: { routes: AppRoute[]; onNavigate?: () => void; collapsed?: boolean }) {
  const { t } = useI18n();
  return (
    <ul className="nav__list">
      {routes.map(({ path, nav }) =>
        nav ? (
          <li key={path}>
            <NavLink to={path} end={nav.end} className="nav__link" onClick={onNavigate} title={collapsed ? t(nav.label) : undefined}>
              <UiIcon name={nav.icon} />
              <span className="nav__text">{t(nav.label)}</span>
            </NavLink>
          </li>
        ) : null,
      )}
    </ul>
  );
}

/** The frame round every page: top bar, menu (rail on desktop, drawer on phones) and the accessibility panel. */
export function Shell({ children }: { children: ReactNode }) {
  const { t, lang, setLang, local } = useI18n();
  const { resolvedTheme, setTheme, sound, setSound } = useAppearance();
  const { person, signOut } = useSession();
  const { settings } = useAccessStore();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const main = useRef<HTMLElement>(null);
  const firstRender = useRef(true);
  const [panelOpen, setPanelOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [signOutAsk, setSignOutAsk] = useState(false);
  const scrolled = useScrolled();
  const [railOpen, setRailOpen] = useState<boolean>(() => storage.read<boolean>(StorageKey.RailOpen) !== false);
  const toggleRail = (): void => {
    setRailOpen((open) => {
      storage.write(StorageKey.RailOpen, !open);
      return !open;
    });
  };
  const closePanel = useCallback(() => setPanelOpen(false), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  // This project is the public portal: only public users have a menu.
  const area = person && person.userTypeId !== UserTypeEnum.Internal ? RouteArea.Portal : null;
  const routes = useMemo(
    () => enabledRoutes(settings.features).filter((r) => r.nav && area && r.area === area),
    [settings.features, area],
  );
  // A new page starts at the top, and keyboard and screen-reader users start reading from its content.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
    main.current?.focus({ preventScroll: true });
  }, [pathname]);

  const isDark = resolvedTheme === ResolvedTheme.Dark;
  const otherLang = lang === Language.English ? Language.Arabic : Language.English;

  return (
    <div className="shell">
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); document.getElementById('main')?.focus(); }}>
        {t('shell.skip')}
      </a>
      <header className={cx('topbar', scrolled && 'topbar--scrolled')}>
        {routes.length > 0 && (
          <UiIconButton icon={IconName.Menu} label={t('shell.menu')} className="topbar__menu" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)} />
        )}
        <a href={`#${RoutePath.SignIn}`} className="brand">
          <img src="./brand/adafsa-logo.png" alt={t('app.org')} className="brand__logo" width="106" height="40" />
          <span className="brand__divider" aria-hidden="true" />
          <span className="brand__text">
            <span className="brand__name">{t('app.name')}</span>
            <span className="brand__sub">{t('app.subtitle')}</span>
          </span>
        </a>
        <div className="topbar__actions">
          <div className="topbar__tools" role="group" aria-label={t('shell.tools')}>
          <UiIconButton icon={IconName.Globe} label={t('shell.language')} text={otherLang === Language.Arabic ? 'عربي' : 'EN'} lang={otherLang} onClick={() => setLang(otherLang)} />
          <UiIconButton
            icon={isDark ? IconName.Sun : IconName.Moon}
            label={t(isDark ? 'shell.lightTheme' : 'shell.darkTheme')}
            className="topbar__tool--wide"
            onClick={() => setTheme(isDark ? ThemePreference.Light : ThemePreference.Dark)}
          />
          {settings.features.sound && (
            <UiIconButton icon={sound ? IconName.Volume : IconName.VolumeOff} label={t('a11y.sound')} className="topbar__tool--wide" aria-pressed={sound} onClick={() => setSound(!sound)} />
          )}
          {settings.features.accessibilityPanel && (
            <UiIconButton icon={IconName.Accessibility} label={t('a11y.title')} aria-haspopup="dialog" onClick={() => setPanelOpen(true)} />
          )}
          </div>
          {person && <ActingForSwitcher />}
          {person && (
            <div className="topbar__user">
              <span className="topbar__avatar">
                <UiAvatar name={local(person.name)} src={person.avatar} />
              </span>
              <span className="topbar__user-text">
                <span className="topbar__user-name">{local(person.name)}</span>
                <span className="topbar__user-role">{local(person.title)}</span>
              </span>
              <UiIconButton icon={IconName.Logout} label={t('shell.signOut')} className="topbar__logout" onClick={() => setSignOutAsk(true)} />
            </div>
          )}
        </div>
      </header>

      <div className="shell__body">
        {routes.length > 0 && (
          <nav className={cx('nav', 'nav--rail', !railOpen && 'is-collapsed')} aria-label={t('shell.navigation')}>
            {person && (
              <div className="nav__who">
                <UiAvatar name={local(person.name)} src={person.avatar} size={railOpen ? UiAvatarSize.Lg : UiAvatarSize.Md} />
                <span className="nav__who-text">
                  <span className="nav__who-name">{local(person.name)}</span>
                  <span className="nav__who-role">{local(person.title)}</span>
                </span>
              </div>
            )}
            <NavList routes={routes} collapsed={!railOpen} />
            <UiItemButton className="nav__toggle" aria-expanded={railOpen} aria-label={t(railOpen ? 'shell.collapse' : 'shell.expand')} title={t(railOpen ? 'shell.collapse' : 'shell.expand')} onClick={toggleRail}>
              <UiIcon name={railOpen ? IconName.ArrowStart : IconName.ArrowEnd} />
              <span className="nav__text">{t('shell.collapse')}</span>
            </UiItemButton>
          </nav>
        )}
        <main id="main" ref={main} className="shell__main" tabIndex={-1}>
          {children}
        </main>
      </div>

      <UiDialog open={drawerOpen} onClose={closeDrawer} placement={UiDialogPlacement.Start} title={t('shell.navigation')}>
        <nav className="nav" aria-label={t('shell.navigation')}>
          <NavList routes={routes} onNavigate={closeDrawer} />
        </nav>
      </UiDialog>
      <UiConfirmDialog
        open={signOutAsk}
        title={t('shell.signOutConfirm.title')}
        message={t('shell.signOutConfirm.lead')}
        confirmLabel={t('shell.signOut')}
        confirmIcon={IconName.Logout}
        variant={UiSwalVariant.Logout}
        cancelLabel={t('common.cancel')}
        tone={UiConfirmTone.Danger}
        onConfirm={() => {
          setSignOutAsk(false);
          signOut();
          navigate(RoutePath.SignIn);
        }}
        onCancel={() => setSignOutAsk(false)}
      />
      <AppearancePanel open={panelOpen} onClose={closePanel} />
    </div>
  );
}
