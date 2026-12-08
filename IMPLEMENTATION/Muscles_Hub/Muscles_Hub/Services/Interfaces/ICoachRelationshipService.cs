using Muscles_Hub.DTOs.Relationships;
using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Services.Interfaces;

public interface ICoachRelationshipService
{
    Task<List<CoachDirectoryDto>> GetAvailableCoachesAsync();
    Task<CoachDirectoryDto?> GetCoachDetailsAsync(int coachId);
    Task<AssignmentRequestDto> SubmitAssignmentRequestAsync(int traineeId, CreateAssignmentRequestDto dto);
    Task<bool> CancelAssignmentRequestAsync(int traineeId, int requestId);
    Task<AssignmentRequestDto?> GetPendingRequestForTraineeAsync(int traineeId);
    Task<List<AssignmentRequestDto>> GetCoachRequestsAsync(int coachId, AssignmentRequestStatus? status);
    Task<AcceptRequestResponseDto> AcceptAssignmentRequestAsync(int coachId, int requestId);
    Task<bool> RejectAssignmentRequestAsync(int coachId, int requestId, string rejectionReason);
    Task<CoachTraineeRelationshipDto> AdminAssignOrTransferAsync(int adminId, AdminAssignCoachDto dto);
    Task<List<CoachTraineeRelationshipDto>> GetCoachTraineesAsync(int coachId);
    Task<List<CoachTraineeRelationshipDto>> GetTraineeRelationshipHistoryAsync(int traineeId);
    Task<List<CoachTraineeRelationshipDto>> GetAllRelationshipsAsync();
    Task<CoachTraineeRelationshipDto?> GetActiveRelationshipForTraineeAsync(int traineeId);
}
