import { Suspense, useMemo } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router';
import { AppearanceProvider } from './core/appearance/providers/AppearanceProvider';
import { AccessStoreProvider, useAccessStore } from './core/data/providers/AccessStoreProvider';
import { I18nProvider, useI18n } from './core/i18n/providers/I18nProvider';
import { RouteGuard } from './core/routes/components/RouteGuard';
import { enabledRoutes } from './core/routes/constants/routes.constants';
import { RoutePath } from './core/routes/enums/route-path.enum';
import type { AppRoute } from './core/routes/interfaces/app-route.interface';
import { HttpProvider } from './core/http/providers/HttpProvider';
import { SessionProvider } from './core/session/providers/SessionProvider';
import { Shell } from './features/layout/components/Shell';
import { UiPageSkeleton, UiToastProvider } from './shared/ui';

/** Builds the routes from routes.constants.ts and the feature switches. Bare routes (simulated identity pages) skip the app frame. */
function AppRoutes() {
  const { t } = useI18n();
  const { settings } = useAccessStore();
  const routes = useMemo(() => enabledRoutes(settings.features), [settings.features]);

  const element = ({ area, page: Page }: AppRoute) => (
    <RouteGuard area={area}>
      <Page />
    </RouteGuard>
  );
  const skeleton = <UiPageSkeleton label={t('loader.page')} />;

  return (
    <Routes>
      {routes.filter((r) => r.bare).map((r) => (
        <Route key={r.path} path={r.path} element={<Suspense fallback={skeleton}>{element(r)}</Suspense>} />
      ))}
      <Route
        path="*"
        element={
          <Shell>
            <Suspense fallback={skeleton}>
              <Routes>
                {routes.filter((r) => !r.bare).map((r) => <Route key={r.path} path={r.path} element={element(r)} />)}
                <Route path="*" element={<Navigate to={RoutePath.SignIn} replace />} />
              </Routes>
            </Suspense>
          </Shell>
        }
      />
    </Routes>
  );
}

/** Providers, outermost first: display settings, words, data, sign-in, messages, the HTTP client. */
export function App() {
  return (
    <AppearanceProvider>
      <I18nProvider>
        <AccessStoreProvider>
          <SessionProvider>
            <UiToastProvider>
              <HttpProvider>
                <HashRouter>
                  <AppRoutes />
                </HashRouter>
              </HttpProvider>
            </UiToastProvider>
          </SessionProvider>
        </AccessStoreProvider>
      </I18nProvider>
    </AppearanceProvider>
  );
}
