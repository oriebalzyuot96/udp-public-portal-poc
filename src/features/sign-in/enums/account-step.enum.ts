/** The steps of the sign-in with an existing account of a legacy public application (FRS-UDP-UM V1.0 UC-15). */
export enum AccountStep {
  /** Identifier (username, e-mail or mobile) and password. */
  SignIn = 'sign-in',
  /** Second factor: a one-time code by e-mail or SMS (FR-LOC-04). */
  Otp = 'otp',
  /** The password cannot be used: too many wrong tries, or nothing to move. Reset with a one-time code. */
  Locked = 'locked',
  Moved = 'moved',
}
