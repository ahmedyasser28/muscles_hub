export type ComplaintStatus = 'Submitted' | 'UnderReview' | 'Resolved' | 'Rejected';

export type ComplaintActionType = 'Submitted' | 'StatusChanged' | 'ResolutionAdded';

export interface CreateComplaintDto {
  coachId: number;
  subject: string;
  description: string;
}

export interface ComplaintAuditEntryDto {
  id: number;
  complaintId: number;
  actorId: number;
  actorName: string;
  actorRole: string;
  previousStatus?: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  actionType: ComplaintActionType | string;
  resolutionNotes?: string | null;
  timestampUtc: string;
}

export interface ComplaintDto {
  id: number;
  traineeId: number;
  traineeName: string;
  traineeEmail: string;
  coachId: number;
  coachName: string;
  coachEmail: string;
  relationshipId?: number | null;
  subject: string;
  description: string;
  status: ComplaintStatus;
  adminResolution?: string | null;
  resolvedByAdminId?: number | null;
  resolvedByAdminName?: string | null;
  resolvedAtUtc?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  auditEntries?: ComplaintAuditEntryDto[];
}
