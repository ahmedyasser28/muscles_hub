import { ComplaintStatus, ComplaintDto } from './complaint';
import { CoachTraineeRelationshipDto } from './coach';

export interface AdminUserDto {
  id: number;
  email: string;
  fullName: string;
  role?: string;
}

export interface AdminAssignCoachDto {
  coachId: number;
  traineeId: number;
  notes?: string;
}

export interface UpdateComplaintStatusDto {
  newStatus: ComplaintStatus;
  resolutionNotes?: string;
}

export interface AdminDashboardStats {
  totalTrainees: number;
  totalCoaches: number;
  pendingComplaints: number;
  activeRelationships: number;
}
