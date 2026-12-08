import { apiFetch } from "./client";

export interface CoachDirectoryItem {
  id: number;
  fullName: string;
  email: string;
  specialty?: string | null;
  bio?: string | null;
  activeAthletesCount: number;
  isAvailable: boolean;
  maxCapacity: number;
}

export interface AssignmentRequestItem {
  id: number;
  traineeId: number;
  traineeName: string;
  traineeEmail: string;
  coachId: number;
  coachName: string;
  coachEmail: string;
  requestType: "InitialAssignment" | "CoachChange";
  currentCoachId?: number | null;
  currentCoachName?: string | null;
  status: "Pending" | "Accepted" | "Rejected" | "Cancelled";
  notes?: string | null;
  rejectionReason?: string | null;
  createdAtUtc: string;
  respondedAtUtc?: string | null;
  rowVersion: string;
}

export interface CoachTraineeRelationshipItem {
  id: number;
  coachId: number;
  coachName: string;
  coachEmail: string;
  traineeId: number;
  traineeName: string;
  traineeEmail: string;
  status: "Active" | "Terminated" | "Transferred";
  startedAtUtc: string;
  endedAtUtc?: string | null;
  terminationReason?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export async function getAvailableCoaches(): Promise<CoachDirectoryItem[]> {
  return apiFetch<CoachDirectoryItem[]>("/coaches");
}

export async function getCoachDetails(coachId: number): Promise<CoachDirectoryItem> {
  return apiFetch<CoachDirectoryItem>(`/coaches/${coachId}`);
}

export async function submitAssignmentRequest(coachId: number, notes?: string): Promise<AssignmentRequestItem> {
  return apiFetch<AssignmentRequestItem>("/requests", {
    method: "POST",
    body: JSON.stringify({ coachId, notes }),
  });
}

export async function getMyPendingRequest(): Promise<AssignmentRequestItem | null> {
  return apiFetch<AssignmentRequestItem | null>("/requests/my-pending");
}

export async function cancelAssignmentRequest(requestId: number): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/requests/${requestId}`, {
    method: "DELETE",
  });
}

export async function getCoachRequests(coachId: number, status?: string): Promise<AssignmentRequestItem[]> {
  const query = status ? `?status=${status}` : "";
  return apiFetch<AssignmentRequestItem[]>(`/coaches/${coachId}/requests${query}`);
}

export async function acceptAssignmentRequest(coachId: number, requestId: number): Promise<{
  requestId: number;
  relationshipId: number;
  coachId: number;
  traineeId: number;
  status: string;
}> {
  return apiFetch(`/coaches/${coachId}/requests/${requestId}/accept`, {
    method: "POST",
  });
}

export async function rejectAssignmentRequest(
  coachId: number,
  requestId: number,
  rejectionReason: string
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>(`/coaches/${coachId}/requests/${requestId}/reject`, {
    method: "POST",
    body: JSON.stringify({ rejectionReason }),
  });
}

export async function getCoachTrainees(coachId: number): Promise<CoachTraineeRelationshipItem[]> {
  return apiFetch<CoachTraineeRelationshipItem[]>(`/coaches/${coachId}/trainees`);
}

export async function getTraineeRelationshipHistory(traineeId: number): Promise<CoachTraineeRelationshipItem[]> {
  return apiFetch<CoachTraineeRelationshipItem[]>(`/trainees/${traineeId}/relationship-history`);
}

export async function getActiveCoachForTrainee(traineeId: number): Promise<CoachTraineeRelationshipItem | null> {
  return apiFetch<CoachTraineeRelationshipItem | null>(`/trainees/${traineeId}/active-coach`);
}

export async function getAllRelationships(): Promise<CoachTraineeRelationshipItem[]> {
  return apiFetch<CoachTraineeRelationshipItem[]>("/admin/relationships");
}

export async function adminAssignCoach(
  coachId: number,
  traineeId: number,
  notes?: string
): Promise<CoachTraineeRelationshipItem> {
  return apiFetch<CoachTraineeRelationshipItem>("/admin/relationships/assign", {
    method: "POST",
    body: JSON.stringify({ coachId, traineeId, notes }),
  });
}
