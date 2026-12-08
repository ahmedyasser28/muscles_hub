using System.Data;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Complaints;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class TraineeComplaintService : ITraineeComplaintService
{
    private readonly ApplicationDbContext _db;

    public TraineeComplaintService(ApplicationDbContext db)
    {
        _db = db;
    }

    private static bool IsAccountActive(ApplicationUser? user)
    {
        if (user == null) return false;
        if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > DateTimeOffset.UtcNow)
            return false;
        return true;
    }

    public async Task<ComplaintDto> SubmitComplaintAsync(int traineeId, CreateComplaintDto dto)
    {
        var trainee = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == traineeId);
        if (trainee == null || !IsAccountActive(trainee))
            throw new BadRequestException("Trainee account is invalid or deactivated.");

        var isTrainee = await (from ur in _db.UserRoles
                               join r in _db.Roles on ur.RoleId equals r.Id
                               where ur.UserId == traineeId && r.Name == "Trainee"
                               select ur.UserId).AnyAsync();
        if (!isTrainee)
            throw new ConflictException("User does not currently hold the Trainee role.");

        var coach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == dto.CoachId);
        if (coach == null)
            throw new NotFoundException("Coach account not found.");

        var isCoach = await (from ur in _db.UserRoles
                             join r in _db.Roles on ur.RoleId equals r.Id
                             where ur.UserId == dto.CoachId && r.Name == "Coach"
                             select ur.UserId).AnyAsync();
        if (!isCoach)
            throw new BadRequestException("Target user is not a Coach.");

        // Locate any active or previous relationship for context
        var relationship = await _db.CoachTraineeRelationships.AsNoTracking()
            .Where(r => r.CoachId == dto.CoachId && r.TraineeId == traineeId)
            .OrderByDescending(r => r.StartedAtUtc)
            .FirstOrDefaultAsync();

        using var tx = _db.Database.IsRelational() ? await _db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted) : null;
        try
        {
            var complaint = new TraineeComplaint
            {
                TraineeId = traineeId,
                CoachId = dto.CoachId,
                RelationshipId = relationship?.Id,
                Subject = dto.Subject.Trim(),
                Description = dto.Description.Trim(),
                Status = ComplaintStatus.Submitted,
                CreatedAtUtc = DateTime.UtcNow,
                UpdatedAtUtc = DateTime.UtcNow
            };

            _db.TraineeComplaints.Add(complaint);
            await _db.SaveChangesAsync();

            // Initial audit entry: PreviousStatus is NULL
            var initialAudit = new TraineeComplaintAuditEntry
            {
                ComplaintId = complaint.Id,
                ActorId = traineeId,
                ActorRole = "Trainee",
                PreviousStatus = null,
                NewStatus = ComplaintStatus.Submitted,
                ActionType = ComplaintActionType.Submission,
                ResolutionNotes = null,
                TimestampUtc = DateTime.UtcNow
            };

            _db.TraineeComplaintAuditEntries.Add(initialAudit);
            await _db.SaveChangesAsync();
            if (tx != null) await tx.CommitAsync();

            return await MapToComplaintDtoAsync(complaint.Id);
        }
        catch
        {
            if (tx != null) await tx.RollbackAsync();
            throw;
        }
    }

    public async Task<List<ComplaintDto>> GetTraineeComplaintsAsync(int traineeId)
    {
        var ids = await _db.TraineeComplaints.AsNoTracking()
            .Where(c => c.TraineeId == traineeId)
            .OrderByDescending(c => c.CreatedAtUtc)
            .Select(c => c.Id)
            .ToListAsync();

        var list = new List<ComplaintDto>();
        foreach (var id in ids)
        {
            list.Add(await MapToComplaintDtoAsync(id));
        }
        return list;
    }

    public async Task<ComplaintDto> GetComplaintByIdAsync(int complaintId, int requestingUserId, string userRole)
    {
        if (userRole == "Coach")
            throw new ForbiddenException("Coaches do not have access to complaint details.");

        var complaint = await _db.TraineeComplaints.AsNoTracking().FirstOrDefaultAsync(c => c.Id == complaintId);
        if (complaint == null)
            throw new NotFoundException("Complaint not found.");

        if (userRole == "Trainee" && complaint.TraineeId != requestingUserId)
            throw new ForbiddenException("You can only view your own complaints.");

        return await MapToComplaintDtoAsync(complaint.Id);
    }

    public async Task<List<ComplaintDto>> GetAllComplaintsAsync(ComplaintStatus? statusFilter)
    {
        var query = _db.TraineeComplaints.AsNoTracking();
        if (statusFilter.HasValue)
            query = query.Where(c => c.Status == statusFilter.Value);

        var ids = await query.OrderByDescending(c => c.CreatedAtUtc).Select(c => c.Id).ToListAsync();
        var list = new List<ComplaintDto>();
        foreach (var id in ids)
        {
            list.Add(await MapToComplaintDtoAsync(id));
        }
        return list;
    }

    public async Task<ComplaintDto> UpdateComplaintStatusAsync(int adminId, int complaintId, UpdateComplaintStatusDto dto)
    {
        using var tx = _db.Database.IsRelational() ? await _db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted) : null;
        try
        {
            var complaint = await _db.TraineeComplaints.FirstOrDefaultAsync(c => c.Id == complaintId);
            if (complaint == null)
                throw new NotFoundException("Complaint not found.");

            ValidateTransition(complaint.Status, dto.NewStatus);

            var prevStatus = complaint.Status;
            complaint.Status = dto.NewStatus;
            complaint.UpdatedAtUtc = DateTime.UtcNow;

            ComplaintActionType actionType;

            if (dto.NewStatus == ComplaintStatus.UnderReview)
            {
                actionType = (prevStatus == ComplaintStatus.Resolved || prevStatus == ComplaintStatus.Rejected)
                    ? ComplaintActionType.Reopened
                    : ComplaintActionType.StatusUpdate;

                // When under review (including reopened), clear all resolution fields
                complaint.AdminResolution = null;
                complaint.ResolvedAtUtc = null;
                complaint.ResolvedByAdminId = null;
            }
            else
            {
                if (string.IsNullOrWhiteSpace(dto.ResolutionNotes))
                    throw new BadRequestException("Resolution notes are required when resolving or rejecting a complaint.");

                actionType = ComplaintActionType.ResolutionAdded;
                complaint.AdminResolution = dto.ResolutionNotes;
                complaint.ResolvedAtUtc = DateTime.UtcNow;
                complaint.ResolvedByAdminId = adminId;
            }

            var auditEntry = new TraineeComplaintAuditEntry
            {
                ComplaintId = complaint.Id,
                ActorId = adminId,
                ActorRole = "Admin",
                PreviousStatus = prevStatus,
                NewStatus = dto.NewStatus,
                ActionType = actionType,
                ResolutionNotes = dto.ResolutionNotes,
                TimestampUtc = DateTime.UtcNow
            };

            _db.TraineeComplaintAuditEntries.Add(auditEntry);
            await _db.SaveChangesAsync();
            if (tx != null) await tx.CommitAsync();

            return await MapToComplaintDtoAsync(complaint.Id);
        }
        catch
        {
            if (tx != null) await tx.RollbackAsync();
            throw;
        }
    }

    private static void ValidateTransition(ComplaintStatus current, ComplaintStatus target)
    {
        if (current == target)
            throw new BadRequestException($"Complaint is already in '{current}' status.");

        var isValid = (current, target) switch
        {
            (ComplaintStatus.Submitted, ComplaintStatus.UnderReview) => true,
            (ComplaintStatus.Submitted, ComplaintStatus.Resolved) => true,
            (ComplaintStatus.Submitted, ComplaintStatus.Rejected) => true,
            (ComplaintStatus.UnderReview, ComplaintStatus.Resolved) => true,
            (ComplaintStatus.UnderReview, ComplaintStatus.Rejected) => true,
            (ComplaintStatus.Resolved, ComplaintStatus.UnderReview) => true, // Reopen
            (ComplaintStatus.Rejected, ComplaintStatus.UnderReview) => true, // Reopen
            _ => false
        };

        if (!isValid)
            throw new BadRequestException($"Invalid complaint status transition from '{current}' to '{target}'.");
    }

    private async Task<ComplaintDto> MapToComplaintDtoAsync(int complaintId)
    {
        var c = await _db.TraineeComplaints.AsNoTracking().FirstOrDefaultAsync(x => x.Id == complaintId);
        if (c == null) throw new NotFoundException("Complaint not found.");

        var trainee = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == c.TraineeId);
        var coach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == c.CoachId);
        ApplicationUser? admin = null;
        if (c.ResolvedByAdminId.HasValue)
        {
            admin = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == c.ResolvedByAdminId.Value);
        }

        var audits = await _db.TraineeComplaintAuditEntries.AsNoTracking()
            .Where(a => a.ComplaintId == complaintId)
            .OrderBy(a => a.TimestampUtc)
            .ToListAsync();

        var actorIds = audits.Select(a => a.ActorId).Distinct().ToList();
        var actors = await _db.Users.AsNoTracking()
            .Where(u => actorIds.Contains(u.Id))
            .ToDictionaryAsync(u => u.Id, u => u.FullName);

        return new ComplaintDto
        {
            Id = c.Id,
            TraineeId = c.TraineeId,
            TraineeName = trainee?.FullName ?? string.Empty,
            TraineeEmail = trainee?.Email ?? string.Empty,
            CoachId = c.CoachId,
            CoachName = coach?.FullName ?? string.Empty,
            CoachEmail = coach?.Email ?? string.Empty,
            RelationshipId = c.RelationshipId,
            Subject = c.Subject,
            Description = c.Description,
            Status = c.Status,
            AdminResolution = c.AdminResolution,
            ResolvedByAdminId = c.ResolvedByAdminId,
            ResolvedByAdminName = admin?.FullName,
            ResolvedAtUtc = c.ResolvedAtUtc,
            CreatedAtUtc = c.CreatedAtUtc,
            UpdatedAtUtc = c.UpdatedAtUtc,
            AuditEntries = audits.Select(a => new ComplaintAuditEntryDto
            {
                Id = a.Id,
                ComplaintId = a.ComplaintId,
                ActorId = a.ActorId,
                ActorName = actors.TryGetValue(a.ActorId, out var name) ? name : string.Empty,
                ActorRole = a.ActorRole,
                PreviousStatus = a.PreviousStatus,
                NewStatus = a.NewStatus,
                ActionType = a.ActionType,
                ResolutionNotes = a.ResolutionNotes,
                TimestampUtc = a.TimestampUtc
            }).ToList()
        };
    }
}
