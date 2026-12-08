import { apiClient } from './client';
import { CreateComplaintDto, ComplaintDto } from '../types/complaint';

export const complaintApi = {
  /**
   * Submits a complaint against an assigned or formerly assigned coach
   */
  async submitComplaint(dto: CreateComplaintDto): Promise<ComplaintDto> {
    const response = await apiClient.post<ComplaintDto>('/api/complaints', dto);
    return response.data;
  },

  /**
   * Retrieves all complaints filed by the trainee
   */
  async getTraineeComplaints(traineeId: number): Promise<ComplaintDto[]> {
    const response = await apiClient.get<ComplaintDto[]>(`/api/trainees/${traineeId}/complaints`);
    return response.data;
  },

  /**
   * Retrieves specific complaint details by id
   */
  async getComplaint(id: number): Promise<ComplaintDto> {
    const response = await apiClient.get<ComplaintDto>(`/api/complaints/${id}`);
    return response.data;
  },
};
