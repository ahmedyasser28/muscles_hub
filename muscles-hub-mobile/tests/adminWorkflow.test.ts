import { adminApi } from '../src/api/adminApi';
import { apiClient } from '../src/api/client';

jest.mock('../src/api/client', () => ({
  apiClient: {
    post: jest.fn(),
    get: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
  },
}));

describe('Complete Admin Experience Workflows', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('User Management & Promotion', () => {
    it('retrieves trainees and coaches, promotes trainee, and deletes user', async () => {
      // 1. Get trainees
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [{ id: 1, email: 'trainee@hub.com', fullName: 'Trainee User' }],
      });
      const trainees = await adminApi.getTrainees();
      expect(trainees).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/admin/users');

      // 2. Get coaches
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [{ id: 2, email: 'coach@hub.com', fullName: 'Coach User' }],
      });
      const coaches = await adminApi.getCoaches();
      expect(coaches).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/admin/users/coaches');

      // 3. Promote trainee to coach
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: { id: 1, email: 'trainee@hub.com', fullName: 'Trainee User', role: 'Coach' },
      });
      const promoted = await adminApi.promoteTraineeToCoach(1);
      expect(promoted.role).toBe('Coach');
      expect(apiClient.post).toHaveBeenCalledWith('/api/admin/users/1/make-coach');

      // 4. Delete user
      (apiClient.delete as jest.Mock).mockResolvedValueOnce({ data: {} });
      await adminApi.deleteAccount(99);
      expect(apiClient.delete).toHaveBeenCalledWith('/api/admin/users/99');
    });
  });

  describe('Complaints Moderation & Arbitration', () => {
    it('retrieves complaints and updates status with resolution notes', async () => {
      // 1. Get complaints with status filter
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [
          {
            id: 10,
            subject: 'Missed workout check-in',
            status: 'Submitted',
            traineeName: 'Alex',
            coachName: 'Coach Sam',
          },
        ],
      });
      const complaints = await adminApi.getAllComplaints('Submitted');
      expect(complaints).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/admin/complaints', {
        params: { status: 'Submitted' },
      });

      // 2. Update status to Resolved
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 10,
          status: 'Resolved',
          adminResolution: 'Coach contacted and reschedule confirmed.',
        },
      });
      const updated = await adminApi.updateComplaintStatus(10, {
        newStatus: 'Resolved',
        resolutionNotes: 'Coach contacted and reschedule confirmed.',
      });
      expect(updated.status).toBe('Resolved');
      expect(apiClient.post).toHaveBeenCalledWith('/api/admin/complaints/10/status', {
        newStatus: 'Resolved',
        resolutionNotes: 'Coach contacted and reschedule confirmed.',
      });

      // 3. Fetch single complaint detail with audit timeline
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 10,
          status: 'Resolved',
          auditEntries: [
            { id: 1, actionType: 'StatusChange', newStatus: 'Resolved', timestampUtc: '2026-11-10T11:00:00Z' },
          ],
        },
      });
      const single = await adminApi.getComplaint(10);
      expect(single.auditEntries).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/complaints/10');
    });
  });

  describe('Relationship Oversight & Direct Assignment', () => {
    it('retrieves all relationships and executes administrative assignment', async () => {
      // 1. Get relationships
      (apiClient.get as jest.Mock).mockResolvedValueOnce({
        data: [
          {
            id: 50,
            coachId: 2,
            coachName: 'Coach Sam',
            traineeId: 1,
            traineeName: 'Trainee User',
            status: 0,
            startedAtUtc: '2026-11-01T00:00:00Z',
          },
        ],
      });
      const rels = await adminApi.getAllRelationships();
      expect(rels).toHaveLength(1);
      expect(apiClient.get).toHaveBeenCalledWith('/api/admin/relationships');

      // 2. Assign / transfer coach
      (apiClient.post as jest.Mock).mockResolvedValueOnce({
        data: {
          id: 51,
          coachId: 3,
          traineeId: 1,
          status: 0,
          startedAtUtc: '2026-11-10T00:00:00Z',
        },
      });
      const assigned = await adminApi.assignCoach({
        coachId: 3,
        traineeId: 1,
        notes: 'Transferred by Admin request',
      });
      expect(assigned.id).toBe(51);
      expect(apiClient.post).toHaveBeenCalledWith('/api/admin/relationships/assign', {
        coachId: 3,
        traineeId: 1,
        notes: 'Transferred by Admin request',
      });
    });
  });
});
