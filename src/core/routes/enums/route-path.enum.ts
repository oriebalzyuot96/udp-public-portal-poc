/**
 * Every route lives here, once. App.tsx builds the router from this list, the shell builds its
 * navigation from it, and pages link with routeTo() instead of typing paths.
 */
export enum RoutePath {
  SignIn = '/',
  CustomerSignIn = '/sign-in/customer',
  UaePass = '/sign-in/uae-pass',
  FromTamm = '/sign-in/tamm',
  LocalAccount = '/sign-in/account',
  ForgotPassword = '/sign-in/account/forgot',
  LinkUaePass = '/sign-in/link-uae-pass',
  Portal = '/portal',
  ChooseEstablishment = '/portal/choose',
  /** UC-14 / FR-LOC-06: a local account lands on a stand-in for its own application. */
  LocalApp = '/portal/app',
  MyData = '/portal/my-data',
  Representatives = '/portal/representatives',
}
