/** An account in one of the four existing public applications (FRS-UDP-UM V1.0 section 3, application table, UM-OP-26). */
export interface LegacyAccount {
  email: string;
  app: string;
  /** null when the legacy store holds no usable hash: the person must reset. */
  password: string | null;
  migrated: boolean;
  udpCid: string;
  /** The person in public/data/{en,ar}/people.json who signs in with this account. */
  personId: string;
  /** The other identifiers the application knew (FR-LOC-02: username, e-mail or mobile). */
  username?: string;
  /** 971… without the plus. */
  mobile?: string;
  /** Emirates ID held in the legacy data, used to check a UAE PASS link (FR-LOC-07). */
  emiratesId?: string | null;
  /** Simulated server state: wrong passwords in a row, a password check waiting for its one-time code, a linked UAE PASS. */
  failedAttempts?: number;
  otpPending?: boolean;
  linkedUaePass?: string | null;
}
