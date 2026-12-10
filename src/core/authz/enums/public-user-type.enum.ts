/**
 * The public user's type, by id (like UserTypeEnum). Set at every sign-in from verified attributes only,
 * never from what the user types (SRS-SS-IAMAUTH 4.4, FR-CU-03, BR-04).
 */
export enum PublicUserType {
  /** UAE PASS SOP2/SOP3, Emirates ID, UAE nationality confirmed with ICP (FR-CU-04). */
  Citizen = '1',
  /** UAE PASS SOP2/SOP3, Emirates ID, not UAE national. */
  Resident = '2',
  /** UAE PASS visitor profile, no Emirates ID. */
  Visitor = '3',
  /** UAE PASS SOP1: identity not verified. */
  Basic = '4',
  /** Foreign trade partner on an approved local account (UT-09). */
  TradePartner = '5',
  /** An existing user of a legacy ADAFSA public application on a local account (FRS-UDP-UM V1.0 section 3, customer_type = app_user). */
  AppUser = '6',
}
