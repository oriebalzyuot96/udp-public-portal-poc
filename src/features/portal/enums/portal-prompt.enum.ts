/** The explanation shown when a customer tries something their sign-in does not allow. */
export enum PortalPrompt {
  /** SOP1: how to upgrade in UAE PASS (AC-09), in Arabic and English. */
  Upgrade = 'upgrade',
  /** Local account acting for an establishment or doing a UAE PASS-only action: link UAE PASS (AC-21). */
  Link = 'link',
  /** Local account on a service of the public portal, which is not one of its applications (FR-LOC-06, AC-21; FRS-UDP-UM V1.0 UM-FR-031). */
  NotThisApp = 'not-this-app',
  /** Linked local account signed in with the password: sign in with UAE PASS for this. */
  UseUaePass = 'use-uae-pass',
}
