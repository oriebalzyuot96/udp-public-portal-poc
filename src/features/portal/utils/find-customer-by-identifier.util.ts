import type { Person } from '../../../core/data/interfaces/person.interface';
import type { UaePassAccount } from '../../sign-in/interfaces/uae-pass-account.interface';

const digits = (value: string): string => value.replace(/\D/g, '');

/**
 * The customer whose Emirates ID or ADAFSA Profile ID is the one entered, among the given people; undefined when none
 * matches. Dashes and spaces in an Emirates ID, and the case of a Profile ID, do not matter.
 */
export function findCustomerByIdentifier(identifier: string, people: Person[], accounts: UaePassAccount[]): Person | undefined {
  const entered = identifier.trim();
  if (!entered) return undefined;
  const byProfile = people.find((p) => p.udpCid !== null && p.udpCid.toLowerCase() === entered.toLowerCase());
  if (byProfile) return byProfile;
  const eid = digits(entered);
  if (eid.length !== 15) return undefined;
  const account = accounts.find((a) => a.emiratesId !== null && digits(a.emiratesId) === eid);
  return account ? people.find((p) => p.id === account.personId) : undefined;
}
