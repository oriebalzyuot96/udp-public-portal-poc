/**
 * FRS-UDP-UM V1.0 section 10.1: the status of the access to the UDP, kept apart from the identity account (held by
 * UAE PASS) and from each role or authority relationship. Missing on a person means active.
 */
export enum UdpAccessStatus {
  Active = 'active',
  Suspended = 'suspended',
  Ended = 'ended',
}
