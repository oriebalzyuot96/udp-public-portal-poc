import type { CustomerStanding } from '../enums/customer-standing.enum';

export interface CustomerStatus {
  standing: CustomerStanding;
  /** The legacy application of a local account (for example "Smart Subsidy Feed"). */
  app: string | null;
  /** The level of the sign-in used this time: SOP1/2/3 or LOCAL. */
  loa: string;
}
