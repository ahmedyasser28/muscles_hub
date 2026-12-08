import { apiClient } from './client';
import {
  AdminUserDto,
  AdminAssignCoachDto,
  UpdateComplaintStatusDto,
} from '../types/admin';
import { ComplaintDto, ComplaintStatus } from '../types/complaint';
import { CoachTraineeRelationshipDto } from '../types/coach';

export const adminApi = {
  /**
   * Retrieves all registered trainees in the system
   */
  async getTrainees(): Promise<AdminUserDto[]> {
    const response = await apiClient.get<AdminUserDto[]>('/api/admin/users');
    return response.data;
  },

  /**
   * Retrieves all registered coaches in the system
   */
  async getCoaches(): Promise<AdminUserDto[]> {
    const response = await apiClient.get<AdminUserDto[]>('/api/admin/users/coaches');
    return response.data;
  },

  /**
   * Promotes an existing trainee to coach role
   */
  async promoteTraineeToCoach(userId: number): Promise<AdminUserDto> {
    const response = await apiClient.post<AdminUserDto>(
      `/api/admin/users/${userId}/make-coach`
    );
    return response.data;
  },

  /**
   * Deletes a user account (if no cascade integrity blockers exist)
   */
  async deleteAccount(userId: number): Promise<void> {
    await apiClient.delete(`/api/admin/users/${userId}`);
  },

  /**
   * Retrieves all complaints in the platform, optionally filtered by status
   */
  async getAllComplaints(status?: ComplaintStatus): Promise<ComplaintDto[]> {
    const params = status ? { status } : {};
    const response = await apiClient.get<ComplaintDto[]>('/api/admin/complaints', {
      params,
    });
    return response.data;
  },

  /**
   * Retrieves single complaint details with audit timeline
   */
  async getComplaint(complaintId: number): Promise<ComplaintDto> {
    const response = await apiClient.get<ComplaintDto>(`/api/complaints/${complaintId}`);
    return response.data;
  },

  /**
   * Updates complaint status and appends resolution notes
   */
  async updateComplaintStatus(
    complaintId: number,
    dto: UpdateComplaintStatusDto
  ): Promise<ComplaintDto> {
    const response = await apiClient.post<ComplaintDto>(
      `/api/admin/complaints/${complaintId}/status`,
      dto
    );
    return response.data;
  },

  /**
   * Retrieves all coach-trainee relationships across the system
   */
  async getAllRelationships(): Promise<CoachTraineeRelationshipDto[]> {
    const response = await apiClient.get<CoachTraineeRelationshipDto[]>(
      '/api/admin/relationships'
    );
    return response.data;
  },

  /**
   * Manually assigns or transfers a trainee to a coach
   */
  async assignCoach(dto: AdminAssignCoachDto): Promise<CoachTraineeRelationshipDto> {
    const response = await apiClient.post<CoachTraineeRelationshipDto>(
      '/api/admin/relationships/assign',
      dto
    );
    return response.data;
  },
};
