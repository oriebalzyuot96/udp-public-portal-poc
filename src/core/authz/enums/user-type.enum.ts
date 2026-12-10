/**
 * Who the signed-in user is, by id (like Digital Contracts' UserTypeEnum). Two types only: staff and everyone else.
 * An existing user of a existing ADAFSA application (FRS-UDP-UM V1.0 section 3, UM-OP-26) is External too: a public user on a local
 * account, told apart by PublicUserType.AppUser ('6', customer_type = app_user, loa = LOCAL).
 */
export enum UserTypeEnum {
  /** ADAFSA staff, signed in through DGE Entra ID (UT-01 to UT-04, UT-11 to UT-13). */
  Internal = '1',
  /** Members of the public: UAE PASS (UT-05 to UT-08), or a local account for foreign trade partners (UT-09) and existing application users (FRS-UDP-UM V1.0 section 3). */
  External = '2',
}
