import type { IdentityProvider } from '../../../core/data/enums/identity-provider.enum';

/** How the current person signed in this time: after a link, loa follows the method used (FR-LOC-07). */
export interface RememberedSignIn {
  via: IdentityProvider;
  loa: string;
}
