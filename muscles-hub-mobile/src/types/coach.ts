export type AssignmentRequestStatus = 0 | 1 | 2 | 3; // 0=Pending, 1=Accepted, 2=Rejected, 3=Cancelled
export type RelationshipStatus = 0 | 1 | 2; // 0=Active, 1=Terminated, 2=Transferred

export interface CoachDirectoryDto {
  id: number;
  fullName: string;
  email: string;
  specialty?: string | null;
  bio?: string | null;
  activeAthletesCount: number;
  isAvailable: boolean;
  maxCapacity: number;
}

export interface CoachTraineeRelationshipDto {
  id: number;
  coachId: number;
  coachName: string;
  coachEmail: string;
  traineeId: number;
  traineeName: string;
  traineeEmail: string;
  status: RelationshipStatus;
  startedAtUtc: string;
  endedAtUtc?: string | null;
  terminationReason?: string | null;
}

export interface AssignmentRequestDto {
  id: number;
  traineeId: number;
  traineeName: string;
  traineeEmail: string;
  coachId: number;
  coachName: string;
  coachEmail: string;
  requestType: number;
  currentCoachId?: number | null;
  currentCoachName?: string | null;
  status: AssignmentRequestStatus;
  notes?: string | null;
  rejectionReason?: string | null;
  createdAtUtc: string;
}

export interface CreateAssignmentRequestDto {
  coachId: number;
  notes?: string;
}

export interface RejectAssignmentRequestDto {
  rejectionReason: string;
}

export interface AcceptRequestResponseDto {
  requestId: number;
  relationshipId: number;
  coachId: number;
  traineeId: number;
  status: string;
}

