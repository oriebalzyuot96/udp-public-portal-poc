import { UdpAccessStatus } from '../../../core/data/enums/udp-access-status.enum';
import type { Person } from '../../../core/data/interfaces/person.interface';

/**
 * FRS-UDP-UM V1.0 UM-FR-038 / UM-FR-069: a suspended or ended access to the UDP refuses every protected operation,
 * acting for a company included, even while the UAE PASS session is still valid (AC-UM-08, AC-UM-48).
 */
export const udpAccessBlocked = (person: Person | null | undefined): boolean =>
  Boolean(person?.udpAccess && person.udpAccess !== UdpAccessStatus.Active);
