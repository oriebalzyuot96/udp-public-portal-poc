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
  /** FRS-UDP-UM V1.0 UC-16: a public read, open without sign-in. */
  PublicZadna = '/public/zadna',
  Portal = '/portal',
  ChooseEstablishment = '/portal/choose',
  /** FRS-UDP-UM V1.0 UC-15 / FR-LOC-06: an existing application account lands on a stand-in for its own application. */
  LocalApp = '/portal/app',
  MyData = '/portal/my-data',
  Representatives = '/portal/representatives',
}
