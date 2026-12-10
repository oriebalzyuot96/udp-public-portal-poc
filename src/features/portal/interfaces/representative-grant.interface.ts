import type { NominationStatus } from '../enums/nomination-status.enum';

/** A representative nominated by the signatory (FRS-UDP-UM V1.0 UC-14, UM-FR-062, UM-FR-063). */
export interface RepresentativeGrant {
  id: string;
  personId: string;
  /** A business task id, or '' for every service of the establishment. */
  service: string;
  until: string;
  status: NominationStatus;
  /** A change of scope the signatory asked for, waiting for validation; the current scope stays meanwhile. */
  requestedService: string | null;
}
