import { apiFetch } from "./client";

export interface ComplaintAuditEntryItem {
  id: number;
  complaintId: number;
  actorId: number;
  actorName: string;
  actorRole: string;
  previousStatus?: string | null;
  newStatus: string;
  actionType: string;
  resolutionNotes?: string | null;
  timestampUtc: string;
}

export interface ComplaintItem {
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
  status: "Submitted" | "UnderReview" | "Resolved" | "Rejected";
  adminResolution?: string | null;
  resolvedByAdminId?: number | null;
  resolvedByAdminName?: string | null;
  resolvedAtUtc?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  auditEntries: ComplaintAuditEntryItem[];
}

export async function submitComplaint(coachId: number, subject: string, description: string): Promise<ComplaintItem> {
  return apiFetch<ComplaintItem>("/complaints", {
    method: "POST",
    body: JSON.stringify({ coachId, subject, description }),
  });
}

export async function getTraineeComplaints(traineeId: number): Promise<ComplaintItem[]> {
  return apiFetch<ComplaintItem[]>(`/trainees/${traineeId}/complaints`);
}

export async function getComplaintById(complaintId: number): Promise<ComplaintItem> {
  return apiFetch<ComplaintItem>(`/complaints/${complaintId}`);
}

export async function getAllComplaints(status?: string): Promise<ComplaintItem[]> {
  const query = status ? `?status=${status}` : "";
  return apiFetch<ComplaintItem[]>(`/admin/complaints${query}`);
}

export async function updateComplaintStatus(
  complaintId: number,
  newStatus: string,
  resolutionNotes?: string
): Promise<ComplaintItem> {
  return apiFetch<ComplaintItem>(`/admin/complaints/${complaintId}/status`, {
    method: "POST",
    body: JSON.stringify({ newStatus, resolutionNotes }),
  });
}
