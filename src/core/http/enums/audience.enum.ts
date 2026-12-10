/** Each API accepts only tokens issued for it (SRS-SS-IAMAUTH 5.7: audience-bound tokens). */
export enum Audience {
  Udp = 'api://udp',
  Permits = 'api://permits',
  Fees = 'api://fees',
}
