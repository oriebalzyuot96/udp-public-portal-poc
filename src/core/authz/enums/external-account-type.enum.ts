/**
 * How an External user signs in, by id. Under UserTypeEnum.External there are two kinds of account:
 * UAE PASS (SRS-SS-IAMAUTH FR-CU-01) and the old local account of a existing ADAFSA application (FRS-UDP-UM V1.0 section 3, application table, UM-OP-26; FR-LOC-01).
 */
export enum ExternalAccountType {
  /** UAE PASS through External ID: citizen, resident, visitor or basic (PublicUserType '1' to '4'). */
  UaePass = '1',
  /** Existing user of Learning Hub, Smart Subsidy Feed, CFMS or ZADNA Rating (FRS-UDP-UM V1.0 section 3): local account, loa = LOCAL (PublicUserType.AppUser '6'). */
  OldAccount = '2',
}
