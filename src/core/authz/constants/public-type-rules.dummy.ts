import { PublicAction as A } from '../enums/public-action.enum';
import { PublicServiceGroup as G } from '../enums/public-service-group.enum';
import { PublicUserType as U } from '../enums/public-user-type.enum';
import type { PublicTypeRule } from '../interfaces/public-type-rule.interface';

const ALL = [A.Browse, A.Enquire, A.SaveDraft, A.Submit, A.SignDeclaration, A.ActForEstablishment];

/**
 * DUMMY DATA, from the classification table of SRS-SS-IAMAUTH 4.4 (FR-CU-03 to FR-CU-06, BR-06, FR-LOC-06).
 * The real list comes from each service's declared minimum level and accepted customer types (FR-CU-05).
 * Which services are open to visitors and SOP1 users is still open (Q-05).
 * FRS-UDP-UM V1.0 UM-FR-055 (which wins over the SRS here): classification is independent of residence, so a visitor may
 * act for an establishment when he holds a valid relationship with it.
 */
export const PUBLIC_TYPE_RULES: Record<U, PublicTypeRule> = {
  [U.Citizen]: { levels: ['SOP2', 'SOP3'], services: [G.Individual, G.CitizenOnly], actions: ALL, sources: ['FR-CU-03', 'FR-CU-04', 'AC-06'] },
  [U.Resident]: { levels: ['SOP2', 'SOP3'], services: [G.Individual], actions: ALL, sources: ['FR-CU-03', 'AC-07'] },
  [U.Visitor]: { levels: ['SOP1', 'SOP3'], services: [G.Visitor], actions: [A.Browse, A.Enquire, A.SaveDraft, A.Submit, A.ActForEstablishment], sources: ['FR-CU-03', 'AC-08', 'Q-05', 'UM-FR-055'] },
  [U.Basic]: { levels: ['SOP1'], services: [G.Individual], actions: [A.Browse, A.Enquire, A.SaveDraft], sources: ['FR-CU-06', 'BR-06', 'AC-09'] },
  [U.TradePartner]: { levels: ['LOCAL'], services: [G.Trade], actions: [A.Browse, A.Enquire, A.SaveDraft, A.Submit], sources: ['FR-CU-01', 'UT-09'] },
  [U.AppUser]: { levels: ['LOCAL'], services: [G.OwnApplication], actions: [A.Browse, A.Enquire, A.SaveDraft, A.Submit], sources: ['FR-LOC-05', 'FR-LOC-06', 'AC-21'] },
};

/** Every service group and action, so the summary can also say what is not allowed. */
export const ALL_PUBLIC_GROUPS = [G.Individual, G.CitizenOnly, G.Visitor, G.Trade];
export const ALL_PUBLIC_ACTIONS = ALL;
