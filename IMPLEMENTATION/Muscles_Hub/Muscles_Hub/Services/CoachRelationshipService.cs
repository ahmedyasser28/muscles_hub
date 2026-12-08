using System.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Relationships;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class CoachRelationshipService : ICoachRelationshipService
{
    private readonly ApplicationDbContext _db;

    public CoachRelationshipService(ApplicationDbContext db)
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

    public async Task<List<CoachDirectoryDto>> GetAvailableCoachesAsync()
    {
        var coachUsers = await (from u in _db.Users.AsNoTracking()
                                join ur in _db.UserRoles on u.Id equals ur.UserId
                                join r in _db.Roles on ur.RoleId equals r.Id
                                where r.Name == "Coach"
                                select u).ToListAsync();

        var activeCoaches = coachUsers.Where(IsAccountActive).ToList();
        var coachIds = activeCoaches.Select(c => c.Id).ToList();

        var profiles = await _db.CoachProfiles.AsNoTracking()
            .Where(p => coachIds.Contains(p.CoachId))
            .ToDictionaryAsync(p => p.CoachId);

        var activeCounts = await _db.CoachTraineeRelationships.AsNoTracking()
            .Where(r => coachIds.Contains(r.CoachId) && r.Status == RelationshipStatus.Active)
            .GroupBy(r => r.CoachId)
            .Select(g => new { CoachId = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.CoachId, x => x.Count);

        return activeCoaches.Select(c => new CoachDirectoryDto
        {
            Id = c.Id,
            FullName = c.FullName,
            Email = c.Email ?? string.Empty,
            Specialty = profiles.TryGetValue(c.Id, out var prof) ? prof.Specialties : null,
            Bio = prof?.Bio,
            ActiveAthletesCount = activeCounts.TryGetValue(c.Id, out var count) ? count : 0,
            MaxCapacity = 30
        }).OrderBy(c => c.FullName).ToList();
    }

    public async Task<CoachDirectoryDto?> GetCoachDetailsAsync(int coachId)
    {
        var coach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == coachId);
        if (coach == null || !IsAccountActive(coach)) return null;

        var isCoach = await (from ur in _db.UserRoles
                             join r in _db.Roles on ur.RoleId equals r.Id
                             where ur.UserId == coachId && r.Name == "Coach"
                             select ur.UserId).AnyAsync();
        if (!isCoach) return null;

        var profile = await _db.CoachProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.CoachId == coachId);
        var activeCount = await _db.CoachTraineeRelationships.AsNoTracking()
            .CountAsync(r => r.CoachId == coachId && r.Status == RelationshipStatus.Active);

        return new CoachDirectoryDto
        {
            Id = coach.Id,
            FullName = coach.FullName,
            Email = coach.Email ?? string.Empty,
            Specialty = profile?.Specialties,
            Bio = profile?.Bio,
            ActiveAthletesCount = activeCount,
            MaxCapacity = 30
        };
    }

    public async Task<AssignmentRequestDto> SubmitAssignmentRequestAsync(int traineeId, CreateAssignmentRequestDto dto)
    {
        var trainee = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == traineeId);
        if (trainee == null || !IsAccountActive(trainee))
            throw new BadRequestException("Trainee account is currently deactivated or locked out.");

        var isTrainee = await (from ur in _db.UserRoles
                               join r in _db.Roles on ur.RoleId equals r.Id
                               where ur.UserId == traineeId && r.Name == "Trainee"
                               select ur.UserId).AnyAsync();
        if (!isTrainee)
            throw new ConflictException("User does not currently hold the Trainee role.");

        var coach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == dto.CoachId);
        if (coach == null || !IsAccountActive(coach))
            throw new BadRequestException("Target coach account is invalid or deactivated.");

        var isCoach = await (from ur in _db.UserRoles
                             join r in _db.Roles on ur.RoleId equals r.Id
                             where ur.UserId == dto.CoachId && r.Name == "Coach"
                             select ur.UserId).AnyAsync();
        if (!isCoach)
            throw new BadRequestException("Target user is not a Coach.");

        // Check if coach is at capacity
        var activeCount = await _db.CoachTraineeRelationships.AsNoTracking()
            .CountAsync(r => r.CoachId == dto.CoachId && r.Status == RelationshipStatus.Active);
        if (activeCount >= 30)
            throw new ConflictException("Coach has reached maximum athlete capacity (30 athletes).");

        // Trainee must have at most 1 pending request
        var hasPending = await _db.CoachAssignmentRequests.AsNoTracking()
            .AnyAsync(r => r.TraineeId == traineeId && r.Status == AssignmentRequestStatus.Pending);
        if (hasPending)
            throw new ConflictException("You already have an active pending assignment request. Cancel it before submitting a new one.");

        // Check trainee's current active relationship
        var activeRel = await _db.CoachTraineeRelationships.AsNoTracking()
            .FirstOrDefaultAsync(r => r.TraineeId == traineeId && r.Status == RelationshipStatus.Active);

        AssignmentRequestType requestType;
        int? currentCoachId = null;

        if (activeRel == null)
        {
            requestType = AssignmentRequestType.InitialAssignment;
        }
        else
        {
            if (activeRel.CoachId == dto.CoachId)
                throw new ConflictException("Target coach is already your active coach.");

            requestType = AssignmentRequestType.CoachChange;
            currentCoachId = activeRel.CoachId;
        }

        var request = new CoachAssignmentRequest
        {
            TraineeId = traineeId,
            CoachId = dto.CoachId,
            RequestType = requestType,
            CurrentCoachId = currentCoachId,
            Status = AssignmentRequestStatus.Pending,
            Notes = dto.Notes,
            CreatedAtUtc = DateTime.UtcNow
        };

        try
        {
            _db.CoachAssignmentRequests.Add(request);
            await _db.SaveChangesAsync();
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException sqlEx && (sqlEx.Number == 2601 || sqlEx.Number == 2627))
        {
            throw new ConflictException("You already have a pending assignment request.");
        }

        return await MapToRequestDtoAsync(request.Id);
    }

    public async Task<bool> CancelAssignmentRequestAsync(int traineeId, int requestId)
    {
        var request = await _db.CoachAssignmentRequests.FirstOrDefaultAsync(r => r.Id == requestId && r.TraineeId == traineeId);
        if (request == null)
            throw new NotFoundException("Assignment request not found.");

        if (request.Status != AssignmentRequestStatus.Pending)
            throw new ConflictException("Only pending requests can be cancelled.");

        request.Status = AssignmentRequestStatus.Cancelled;
        request.RespondedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<AssignmentRequestDto?> GetPendingRequestForTraineeAsync(int traineeId)
    {
        var req = await _db.CoachAssignmentRequests.AsNoTracking()
            .FirstOrDefaultAsync(r => r.TraineeId == traineeId && r.Status == AssignmentRequestStatus.Pending);

        if (req == null) return null;
        return await MapToRequestDtoAsync(req.Id);
    }

    public async Task<List<AssignmentRequestDto>> GetCoachRequestsAsync(int coachId, AssignmentRequestStatus? status)
    {
        var query = _db.CoachAssignmentRequests.AsNoTracking().Where(r => r.CoachId == coachId);
        if (status.HasValue)
            query = query.Where(r => r.Status == status.Value);

        var list = await query.OrderByDescending(r => r.CreatedAtUtc).ToListAsync();
        var dtos = new List<AssignmentRequestDto>();
        foreach (var req in list)
        {
            dtos.Add(await MapToRequestDtoAsync(req.Id));
        }
        return dtos;
    }

    public async Task<AcceptRequestResponseDto> AcceptAssignmentRequestAsync(int coachId, int requestId)
    {
        using var tx = await _db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        try
        {
            // 1. Acquire Coach-Level Lock & Validate Coach Active Status + Role
            var lockedCoach = await _db.Users
                .FromSqlRaw("SELECT * FROM [AspNetUsers] WITH (UPDLOCK, ROWLOCK, HOLDLOCK) WHERE [Id] = {0}", coachId)
                .FirstOrDefaultAsync();

            if (lockedCoach == null)
                throw new NotFoundException("Coach account not found.");

            if (!IsAccountActive(lockedCoach))
                throw new BadRequestException("Coach account is currently deactivated or locked out.");

            var isCoach = await (from ur in _db.UserRoles
                                 join r in _db.Roles on ur.RoleId equals r.Id
                                 where ur.UserId == coachId && r.Name == "Coach"
                                 select ur.UserId).AnyAsync();

            if (!isCoach)
                throw new ForbiddenException("Target user does not possess the Coach role.");

            // 2. Lock and retrieve the specific request with UPDLOCK
            var request = await _db.CoachAssignmentRequests
                .FromSqlRaw("SELECT * FROM [CoachAssignmentRequests] WITH (UPDLOCK, ROWLOCK) WHERE [Id] = {0}", requestId)
                .FirstOrDefaultAsync();

            if (request == null)
                throw new NotFoundException("Request not found.");

            if (request.CoachId != coachId)
                throw new ForbiddenException("Cannot accept a request addressed to another coach.");

            if (request.Status != AssignmentRequestStatus.Pending)
                throw new ConflictException("Request is no longer pending.");

            // 3. Re-evaluate Coach Capacity while holding the Coach UPDLOCK
            var currentActiveCount = await _db.CoachTraineeRelationships
                .CountAsync(r => r.CoachId == coachId && r.Status == RelationshipStatus.Active);

            if (currentActiveCount >= 30)
                throw new ConflictException("Coach has reached maximum trainee capacity (30 athletes).");

            // 4. Validate Trainee Status & Role & Strict Request Type Validation
            var trainee = await _db.Users.FindAsync(request.TraineeId);
            if (trainee == null)
                throw new NotFoundException("Trainee account not found.");

            if (!IsAccountActive(trainee))
                throw new BadRequestException("Trainee account is currently deactivated or locked out.");

            // Trainee Role Invariant Validation
            var isTrainee = await (from ur in _db.UserRoles
                                   join r in _db.Roles on ur.RoleId equals r.Id
                                   where ur.UserId == request.TraineeId && r.Name == "Trainee"
                                   select ur.UserId).AnyAsync();

            if (!isTrainee)
                throw new ConflictException("Target user does not currently hold the Trainee role (e.g., promoted to Coach or role revoked).");

            var existingActive = await _db.CoachTraineeRelationships
                .FirstOrDefaultAsync(r => r.TraineeId == request.TraineeId && r.Status == RelationshipStatus.Active);

            switch (request.RequestType)
            {
                case AssignmentRequestType.InitialAssignment:
                    if (existingActive != null)
                        throw new ConflictException("Trainee already has an active coach. A CoachChange request is required.");
                    break;

                case AssignmentRequestType.CoachChange:
                    if (existingActive == null)
                        throw new ConflictException("Trainee has no active coach to transfer from.");

                    if (!request.CurrentCoachId.HasValue)
                        throw new ConflictException("CoachChange request is missing required CurrentCoachId.");

                    if (existingActive.CoachId != request.CurrentCoachId.Value)
                        throw new ConflictException("Current active coach does not match the CurrentCoachId specified in the transfer request.");

                    if (existingActive.CoachId == coachId)
                        throw new ConflictException("Destination Coach cannot be the Trainee's current Coach.");
                    break;

                default:
                    throw new BadRequestException($"Unsupported or unknown assignment request type: '{request.RequestType}'.");
            }

            // 5. Terminate Previous Active Relationship (if CoachChange)
            if (existingActive != null)
            {
                existingActive.Status = RelationshipStatus.Transferred;
                existingActive.EndedAtUtc = DateTime.UtcNow;
                existingActive.TerminationReason = $"Transferred to Coach #{coachId} via Request #{requestId}";
                existingActive.UpdatedAtUtc = DateTime.UtcNow;
            }

            // 6. Create New Active Relationship
            var newRelationship = new CoachTraineeRelationship
            {
                CoachId = coachId,
                TraineeId = request.TraineeId,
                Status = RelationshipStatus.Active,
                StartedAtUtc = DateTime.UtcNow,
                CreatedAtUtc = DateTime.UtcNow,
                UpdatedAtUtc = DateTime.UtcNow
            };
            _db.CoachTraineeRelationships.Add(newRelationship);

            // 7. Mark Request Accepted
            request.Status = AssignmentRequestStatus.Accepted;
            request.RespondedAtUtc = DateTime.UtcNow;

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return new AcceptRequestResponseDto
            {
                RequestId = request.Id,
                RelationshipId = newRelationship.Id,
                CoachId = coachId,
                TraineeId = request.TraineeId,
                Status = "Accepted"
            };
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException sqlEx && (sqlEx.Number == 2601 || sqlEx.Number == 2627))
        {
            await tx.RollbackAsync();
            throw new ConflictException("A concurrent unique constraint violation occurred while establishing the relationship (e.g. concurrent coach assignment or pending request collision). Please refresh and retry.");
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }

    public async Task<bool> RejectAssignmentRequestAsync(int coachId, int requestId, string rejectionReason)
    {
        var request = await _db.CoachAssignmentRequests
            .FirstOrDefaultAsync(r => r.Id == requestId && r.CoachId == coachId);

        if (request == null)
            throw new NotFoundException("Request not found.");

        if (request.Status != AssignmentRequestStatus.Pending)
            throw new ConflictException("Request is no longer pending.");

        request.Status = AssignmentRequestStatus.Rejected;
        request.RejectionReason = rejectionReason;
        request.RespondedAtUtc = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return true;
    }

    public async Task<CoachTraineeRelationshipDto> AdminAssignOrTransferAsync(int adminId, AdminAssignCoachDto dto)
    {
        using var tx = await _db.Database.BeginTransactionAsync(IsolationLevel.ReadCommitted);
        try
        {
            // Acquire same Coach-Level Lock
            var lockedCoach = await _db.Users
                .FromSqlRaw("SELECT * FROM [AspNetUsers] WITH (UPDLOCK, ROWLOCK, HOLDLOCK) WHERE [Id] = {0}", dto.CoachId)
                .FirstOrDefaultAsync();

            if (lockedCoach == null)
                throw new NotFoundException("Coach account not found.");

            if (!IsAccountActive(lockedCoach))
                throw new BadRequestException("Coach account is currently deactivated or locked out.");

            var isCoach = await (from ur in _db.UserRoles
                                 join r in _db.Roles on ur.RoleId equals r.Id
                                 where ur.UserId == dto.CoachId && r.Name == "Coach"
                                 select ur.UserId).AnyAsync();

            if (!isCoach)
                throw new BadRequestException("Target user does not possess the Coach role.");

            var trainee = await _db.Users.FindAsync(dto.TraineeId);
            if (trainee == null)
                throw new NotFoundException("Trainee account not found.");

            if (!IsAccountActive(trainee))
                throw new BadRequestException("Trainee account is currently deactivated or locked out.");

            var isTrainee = await (from ur in _db.UserRoles
                                   join r in _db.Roles on ur.RoleId equals r.Id
                                   where ur.UserId == dto.TraineeId && r.Name == "Trainee"
                                   select ur.UserId).AnyAsync();

            if (!isTrainee)
                throw new ConflictException("Target user does not currently hold the Trainee role.");

            var existingActive = await _db.CoachTraineeRelationships
                .FirstOrDefaultAsync(r => r.TraineeId == dto.TraineeId && r.Status == RelationshipStatus.Active);

            if (existingActive != null && existingActive.CoachId == dto.CoachId)
                throw new ConflictException("Trainee is already actively assigned to this Coach.");

            // Evaluate Coach Capacity under lock
            var currentActiveCount = await _db.CoachTraineeRelationships
                .CountAsync(r => r.CoachId == dto.CoachId && r.Status == RelationshipStatus.Active);

            if (currentActiveCount >= 30)
                throw new ConflictException("Coach has reached maximum trainee capacity (30 athletes).");

            if (existingActive != null)
            {
                existingActive.Status = RelationshipStatus.Transferred;
                existingActive.EndedAtUtc = DateTime.UtcNow;
                existingActive.TerminationReason = dto.Notes ?? $"Reassigned to Coach #{dto.CoachId} by Admin #{adminId}";
                existingActive.UpdatedAtUtc = DateTime.UtcNow;
            }

            var newRelationship = new CoachTraineeRelationship
            {
                CoachId = dto.CoachId,
                TraineeId = dto.TraineeId,
                Status = RelationshipStatus.Active,
                StartedAtUtc = DateTime.UtcNow,
                CreatedAtUtc = DateTime.UtcNow,
                UpdatedAtUtc = DateTime.UtcNow
            };
            _db.CoachTraineeRelationships.Add(newRelationship);

            // If trainee has any pending requests, cancel them
            var pendingRequests = await _db.CoachAssignmentRequests
                .Where(r => r.TraineeId == dto.TraineeId && r.Status == AssignmentRequestStatus.Pending)
                .ToListAsync();

            foreach (var req in pendingRequests)
            {
                req.Status = AssignmentRequestStatus.Cancelled;
                req.RespondedAtUtc = DateTime.UtcNow;
                req.RejectionReason = "Auto-cancelled due to Admin coach assignment.";
            }

            await _db.SaveChangesAsync();
            await tx.CommitAsync();

            return await MapToRelationshipDtoAsync(newRelationship.Id);
        }
        catch (DbUpdateException ex) when (ex.InnerException is SqlException sqlEx && (sqlEx.Number == 2601 || sqlEx.Number == 2627))
        {
            await tx.RollbackAsync();
            throw new ConflictException("A concurrent unique constraint violation occurred during assignment.");
        }
        catch
        {
            await tx.RollbackAsync();
            throw;
        }
    }

    public async Task<List<CoachTraineeRelationshipDto>> GetCoachTraineesAsync(int coachId)
    {
        var rels = await _db.CoachTraineeRelationships.AsNoTracking()
            .Where(r => r.CoachId == coachId && r.Status == RelationshipStatus.Active)
            .OrderByDescending(r => r.StartedAtUtc)
            .ToListAsync();

        var dtos = new List<CoachTraineeRelationshipDto>();
        foreach (var r in rels)
        {
            dtos.Add(await MapToRelationshipDtoAsync(r.Id));
        }
        return dtos;
    }

    public async Task<List<CoachTraineeRelationshipDto>> GetTraineeRelationshipHistoryAsync(int traineeId)
    {
        var rels = await _db.CoachTraineeRelationships.AsNoTracking()
            .Where(r => r.TraineeId == traineeId)
            .OrderByDescending(r => r.StartedAtUtc)
            .ToListAsync();

        var dtos = new List<CoachTraineeRelationshipDto>();
        foreach (var r in rels)
        {
            dtos.Add(await MapToRelationshipDtoAsync(r.Id));
        }
        return dtos;
    }

    public async Task<List<CoachTraineeRelationshipDto>> GetAllRelationshipsAsync()
    {
        var rels = await _db.CoachTraineeRelationships.AsNoTracking()
            .OrderByDescending(r => r.CreatedAtUtc)
            .ToListAsync();

        var dtos = new List<CoachTraineeRelationshipDto>();
        foreach (var r in rels)
        {
            dtos.Add(await MapToRelationshipDtoAsync(r.Id));
        }
        return dtos;
    }

    public async Task<CoachTraineeRelationshipDto?> GetActiveRelationshipForTraineeAsync(int traineeId)
    {
        var rel = await _db.CoachTraineeRelationships.AsNoTracking()
            .FirstOrDefaultAsync(r => r.TraineeId == traineeId && r.Status == RelationshipStatus.Active);

        if (rel == null) return null;
        return await MapToRelationshipDtoAsync(rel.Id);
    }

    private async Task<AssignmentRequestDto> MapToRequestDtoAsync(int requestId)
    {
        var req = await _db.CoachAssignmentRequests.AsNoTracking().FirstOrDefaultAsync(r => r.Id == requestId);
        if (req == null) throw new NotFoundException("Request not found.");

        var trainee = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == req.TraineeId);
        var coach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == req.CoachId);
        ApplicationUser? currentCoach = null;
        if (req.CurrentCoachId.HasValue)
        {
            currentCoach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == req.CurrentCoachId.Value);
        }

        return new AssignmentRequestDto
        {
            Id = req.Id,
            TraineeId = req.TraineeId,
            TraineeName = trainee?.FullName ?? string.Empty,
            TraineeEmail = trainee?.Email ?? string.Empty,
            CoachId = req.CoachId,
            CoachName = coach?.FullName ?? string.Empty,
            CoachEmail = coach?.Email ?? string.Empty,
            RequestType = req.RequestType,
            CurrentCoachId = req.CurrentCoachId,
            CurrentCoachName = currentCoach?.FullName,
            Status = req.Status,
            Notes = req.Notes,
            RejectionReason = req.RejectionReason,
            CreatedAtUtc = req.CreatedAtUtc,
            RespondedAtUtc = req.RespondedAtUtc,
            RowVersion = req.RowVersion
        };
    }

    private async Task<CoachTraineeRelationshipDto> MapToRelationshipDtoAsync(int relId)
    {
        var r = await _db.CoachTraineeRelationships.AsNoTracking().FirstOrDefaultAsync(x => x.Id == relId);
        if (r == null) throw new NotFoundException("Relationship not found.");

        var coach = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == r.CoachId);
        var trainee = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == r.TraineeId);

        return new CoachTraineeRelationshipDto
        {
            Id = r.Id,
            CoachId = r.CoachId,
            CoachName = coach?.FullName ?? string.Empty,
            CoachEmail = coach?.Email ?? string.Empty,
            TraineeId = r.TraineeId,
            TraineeName = trainee?.FullName ?? string.Empty,
            TraineeEmail = trainee?.Email ?? string.Empty,
            Status = r.Status,
            StartedAtUtc = r.StartedAtUtc,
            EndedAtUtc = r.EndedAtUtc,
            TerminationReason = r.TerminationReason,
            CreatedAtUtc = r.CreatedAtUtc,
            UpdatedAtUtc = r.UpdatedAtUtc
        };
    }
}
