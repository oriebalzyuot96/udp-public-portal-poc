import type { LocalText } from '../../i18n/interfaces/local-text.interface';
import type { UserPopulation } from '../enums/user-population.enum';
import type { IdentityProvider } from '../enums/identity-provider.enum';
import type { Assurance } from '../enums/assurance.enum';
import type { Region } from '../enums/region.enum';
import type { CustomerType } from '../enums/customer-type.enum';
import type { Domain } from '../enums/domain.enum';
import type { AccountStatus } from '../enums/account-status.enum';
import type { UdpAccessStatus } from '../enums/udp-access-status.enum';
import type { AdminRole } from '../../authz/enums/admin-role.enum';
import type { UserTypeEnum } from '../../authz/enums/user-type.enum';
import type { ExternalAccountType } from '../../authz/enums/external-account-type.enum';
import type { UserPagePermission } from '../../authz/interfaces/user-page-permission.interface';

export interface Person {
  id: string;
  name: LocalText;
  population: UserPopulation;
  /** Internal (staff) or External (the public). */
  userTypeId: UserTypeEnum;
  /** External users only: UAE PASS or an old application account. */
  externalTypeId?: ExternalAccountType;
  provider: IdentityProvider;
  assurance: Assurance;
  title: LocalText;
  orgUnit: LocalText | null;
  region: Region | null;
  customerType: CustomerType | null;
  /** Customer platform roles from the customer type (decision step 4). */
  platformRoles: string[];
  oid: string;
  udpCid: string | null;
  /** Staff only: the Access Management admin role (B.1). Missing for staff with no access (B-01) and for customers. */
  adminRole?: AdminRole | null;
  /** Domain admins and owners: the domains they administer. Missing means every domain (platform admin, InfoSec, auditor). */
  adminDomains?: Domain[];
  /** The pages and actions the user holds, as the API sends them. When missing, the dummy list for the admin role is used. */
  permissions?: UserPagePermission[];
  /** Profile picture under public/, e.g. avatars/uae/fatima.svg. The first letter shows when it is missing. */
  avatar?: string;
  /** Staff: the domain of their organization unit (people directory filter, interim option). */
  homeDomain?: Domain;
  /** Staff: last sign-in to UDP; null when they never signed in. */
  lastSignIn?: string | null;
  /** FRS-UDP-UM 10.1: the identity account in DGE Entra ID. Missing means active. */
  accountStatus?: AccountStatus;
  /** FRS-UDP-UM V1.0 UM-FR-069 / UC-17: the customer’s access to the UDP, set by the UDP Access Administrator. Missing means active. */
  udpAccess?: UdpAccessStatus;
  /** FR-WF-03: staff claims from DGE (employee number and grade). */
  employeeNumber?: string;
  grade?: string;
  /** FR-CON-01: a contractor, consultant or auditor, with an ADAFSA sponsor and an end date. */
  workforce?: 'contractor';
  sponsorId?: string;
  contractEnd?: string;
}
