using Muscles_Hub.DTOs.Complaints;
using Muscles_Hub.Models.Enums;

namespace Muscles_Hub.Services.Interfaces;

public interface ITraineeComplaintService
{
    Task<ComplaintDto> SubmitComplaintAsync(int traineeId, CreateComplaintDto dto);
    Task<List<ComplaintDto>> GetTraineeComplaintsAsync(int traineeId);
    Task<ComplaintDto> GetComplaintByIdAsync(int complaintId, int requestingUserId, string userRole);
    Task<List<ComplaintDto>> GetAllComplaintsAsync(ComplaintStatus? statusFilter);
    Task<ComplaintDto> UpdateComplaintStatusAsync(int adminId, int complaintId, UpdateComplaintStatusDto dto);
}
