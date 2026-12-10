/** FRS-UDP-UM V1.0 section 10.5 / UC-14: the states of a representative named by a signatory. */
export enum NominationStatus {
  /** Nominated; grants nothing until the corporate authority process validates it (AC-UM-43). */
  Pending = 'pending',
  Active = 'active',
  /** Refused at validation, for example a scope beyond the signatory’s own authority (AC-UM-51). */
  NotActivated = 'not-activated',
  Revoked = 'revoked',
  Expired = 'expired',
}
