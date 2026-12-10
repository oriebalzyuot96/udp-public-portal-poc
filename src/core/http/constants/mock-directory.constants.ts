import { Audience } from '../enums/audience.enum';
import type { LegacyAccount } from '../interfaces/legacy-account.interface';
import type { WorkloadClient } from '../interfaces/workload-client.interface';

// Simulated directory entries that the data files do not cover. Sample values only.

export const WORKLOAD_CLIENTS: WorkloadClient[] = [
  { clientId: 'svc-tamm-sync', audience: Audience.Graph, roles: ['tamm.status.write'] },
  { clientId: 'svc-saviynt-recon', audience: Audience.Udp, roles: ['assignments.read'] },
];

/** Which downstream audiences an API may exchange a user's token for, and the widest scope it may ask. */
export const OBO_ALLOWED: Record<string, Record<string, string[]>> = {
  [Audience.Udp]: { [Audience.Permits]: ['permits.read', 'permits.submit'], [Audience.Fees]: ['fees.read'] },
  [Audience.Permits]: { [Audience.Fees]: ['fees.read'] },
};

export const LEGACY_ACCOUNTS: LegacyAccount[] = [
  { email: 'trainee@example.com', username: 'hessa.s', mobile: '971551230011', emiratesId: '784-1995-2233441-7', app: 'Training', password: 'Legacy#2024', migrated: false, udpCid: 'C-200311', personId: 'p-hessa' },
  { email: 'supplier@example.com', username: 'iqbal.supplies', mobile: '971552340022', emiratesId: null, app: 'Supplier dashboard', password: 'Supplier#2023', migrated: false, udpCid: 'C-200412', personId: 'p-iqbal' },
  { email: 'inspector.self@example.com', username: 'aisha.q', mobile: '971553450033', emiratesId: '784-1992-5566778-1', app: 'Self-inspector', password: null, migrated: false, udpCid: 'C-200519', personId: 'p-aisha' },
];

export const ASSISTED_OTP = '111111';
/** The one-time code the simulated reset e-mail or SMS carries (SRS-SS-IAMAUTH 5.14). */
export const RESET_OTP = '111111';
/** The one-time code of the simulated second factor of a local account (FR-LOC-04). */
export const SIGN_IN_OTP = '111111';
/**
 * Wrong passwords allowed before the account must be reset with a one-time code (AC-23).
 * ASSUMPTION: the SRS does not fix the number; 3 is used for the simulation.
 */
export const MAX_PASSWORD_ATTEMPTS = 3;
/** Shortest new password the simulated tenant accepts. */
export const MIN_PASSWORD_LENGTH = 8;
export const PIM_MAX_HOURS = 8;
export const BREAK_GLASS_HOURS = 4;
export const OFFLINE_WINDOW_HOURS = 8;
