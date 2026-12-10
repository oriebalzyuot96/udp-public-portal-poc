import { useCallback } from 'react';
import { Assurance } from '../../../core/data/enums/assurance.enum';
import type { Person } from '../../../core/data/interfaces/person.interface';
import { useAccessStore } from '../../../core/data/providers/AccessStoreProvider';
import { AREA_HOME } from '../../../core/routes/constants/routes.constants';
import { RouteArea } from '../../../core/routes/enums/route-area.enum';
import { RoutePath } from '../../../core/routes/enums/route-path.enum';
import { CustomerStanding } from '../../portal/enums/customer-standing.enum';
import { customerStatus } from '../../portal/utils/customer-status.util';

/**
 * Where a public user lands after signing in: a verified customer (SOP2/3) linked to
 * more than one establishment chooses who to act for first (FR-EST-01/02); a local (old application) account on
 * the stand-in for its own application (FRS-UDP-UM V1.0 UC-15, FR-LOC-06); everyone else on the portal.
 */
export function useHomeAfterSignIn(): (person: Person) => string {
  const { sel } = useAccessStore();
  return useCallback(
    (person) => {
      const standing = customerStatus(person)?.standing;
      if (standing === CustomerStanding.Local || standing === CustomerStanding.LocalLinked) return RoutePath.LocalApp;
      const verified = person.assurance === Assurance.Sop2 || person.assurance === Assurance.Sop3;
      const active = sel.delegationsOf(person.id).filter((d) => sel.activeDelegation(person.id, d.establishmentId));
      return verified && active.length > 1 ? RoutePath.ChooseEstablishment : AREA_HOME[RouteArea.Portal];
    },
    [sel],
  );
}
