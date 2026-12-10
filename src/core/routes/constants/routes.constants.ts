import { lazy, type ComponentType } from 'react';
import { IconName } from '../../../shared/ui';
import type { AppSettings } from '../../data/interfaces/app-settings.interface';
import { RoutePath } from '../enums/route-path.enum';
import { RouteArea } from '../enums/route-area.enum';
import type { AppRoute } from '../interfaces/app-route.interface';

/** Pages load on first visit; the loader's skeleton shows meanwhile. */
const page = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(async () => ({ default: (await load())[name] }));

export const ROUTES: AppRoute[] = [
  { path: RoutePath.SignIn, area: RouteArea.Public, page: page(() => import('../../../features/sign-in/components/SignInPage'), 'SignInPage') },
  { path: RoutePath.CustomerSignIn, area: RouteArea.Public, bare: true, page: page(() => import('../../../features/sign-in/components/CustomerSignInPage'), 'CustomerSignInPage') },
  { path: RoutePath.UaePass, area: RouteArea.Public, bare: true, page: page(() => import('../../../features/sign-in/components/UaePassPage'), 'UaePassPage') },
  { path: RoutePath.ForgotPassword, area: RouteArea.Public, bare: true, page: page(() => import('../../../features/sign-in/components/ForgotPasswordPage'), 'ForgotPasswordPage') },
  { path: RoutePath.FromTamm, area: RouteArea.Public, bare: true, page: page(() => import('../../../features/sign-in/components/TammHandoverPage'), 'TammHandoverPage') },
  { path: RoutePath.LinkUaePass, area: RouteArea.Public, bare: true, page: page(() => import('../../../features/sign-in/components/LinkUaePassPage'), 'LinkUaePassPage') },
  { path: RoutePath.PublicZadna, area: RouteArea.Public, page: page(() => import('../../../features/public-ops/components/ZadnaPublicPage'), 'ZadnaPublicPage') },
  { path: RoutePath.LocalAccount, area: RouteArea.Public, bare: true, page: page(() => import('../../../features/sign-in/components/LocalAccountPage'), 'LocalAccountPage') },
  {
    path: RoutePath.Portal,
    area: RouteArea.Portal,
    feature: 'customerPortal',
    page: page(() => import('../../../features/portal/components/PortalPage'), 'PortalPage'),
    nav: { label: 'nav.portal', icon: IconName.Building, end: true },
  },
  {
    path: RoutePath.MyData,
    area: RouteArea.Portal,
    page: page(() => import('../../../features/portal/components/MyDataPage'), 'MyDataPage'),
    nav: { label: 'nav.myData', icon: IconName.User },
  },
  {
    path: RoutePath.Representatives,
    area: RouteArea.Portal,
    page: page(() => import('../../../features/portal/components/RepresentativesPage'), 'RepresentativesPage'),
    nav: { label: 'nav.representatives', icon: IconName.Users },
  },
  { path: RoutePath.LocalApp, area: RouteArea.Portal, page: page(() => import('../../../features/portal/components/LocalAppPage'), 'LocalAppPage') },
  { path: RoutePath.ChooseEstablishment, area: RouteArea.Portal, page: page(() => import('../../../features/portal/components/ChooseEstablishmentPage'), 'ChooseEstablishmentPage') },
];

/** The routes switched on in the settings file. */
export const enabledRoutes = (features: AppSettings['features']): AppRoute[] =>
  ROUTES.filter((r) => !r.feature || features[r.feature]);

/** Fills a path's :params, e.g. routeTo(RoutePath.Person, { id: 'p-omar' }) → /admin/people/p-omar. */
export function routeTo(path: RoutePath, params: Record<string, string> = {}): string {
  return path.replace(/:(\w+)/g, (_, key: string) => encodeURIComponent(params[key] ?? ''));
}

/** Where each area starts after sign-in. */
export const AREA_HOME: Record<RouteArea, RoutePath> = {
  [RouteArea.Public]: RoutePath.SignIn,
  [RouteArea.Portal]: RoutePath.Portal,
};
