using System.Data;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Complaints;
using Muscles_Hub.DTOs.Relationships;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;
using Xunit;

namespace Muscles_Hub.Tests;

/// <summary>
/// Real SQL Server concurrency integration tests against MusclesHubDb using independent DbContext instances.
/// Tests actual database row locks (UPDLOCK, HOLDLOCK), transactions, and RowVersion optimistic concurrency tokens.
/// </summary>
public sealed class PhaseCConcurrencyTests : IAsyncDisposable
{
    private const string ConnectionString =
        "Server=localhost;Database=MusclesHubDb;Integrated Security=True;Encrypt=False;TrustServerCertificate=True;";

    private readonly List<int> _createdUserIds = new();
    private readonly List<int> _createdRelationshipIds = new();
    private readonly List<int> _createdRequestIds = new();
    private readonly List<int> _createdComplaintIds = new();

    private static ApplicationDbContext CreateContext()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseSqlServer(ConnectionString)
            .Options;

        return new ApplicationDbContext(options);
    }

    private async Task<ApplicationUser> CreateTestUserAsync(string roleName, string prefix = "cc")
    {
        await using var db = CreateContext();
        var unique = Guid.NewGuid().ToString("N")[..8];
        var email = $"{prefix}_{roleName.ToLower()}_{unique}@muscleshub.test";

        var user = new ApplicationUser
        {
            UserName = email,
            NormalizedUserName = email.ToUpperInvariant(),
            Email = email,
            NormalizedEmail = email.ToUpperInvariant(),
            FullName = $"{prefix} {roleName} {unique}",
            EmailConfirmed = true,
            LockoutEnabled = true,
            CreatedAtUtc = DateTime.UtcNow
        };

        db.Users.Add(user);
        await db.SaveChangesAsync();

        var role = await db.Roles.FirstAsync(r => r.Name == roleName);
        db.UserRoles.Add(new Microsoft.AspNetCore.Identity.IdentityUserRole<int>
        {
            UserId = user.Id,
            RoleId = role.Id
        });

        if (roleName == "Coach")
        {
            db.CoachProfiles.Add(new CoachProfile
            {
                CoachId = user.Id,
                ProfessionalTitle = "Concurrency Test Coach",
                Specialties = "Testing",
                Bio = "Concurrency Test Coach Bio",
                CreatedAtUtc = DateTime.UtcNow,
                UpdatedAtUtc = DateTime.UtcNow
            });
        }
        else if (roleName == "Trainee")
        {
            db.TraineeProfiles.Add(new TraineeProfile
            {
                TraineeId = user.Id,
                DateOfBirth = new DateOnly(1995, 1, 1),
                HeightCm = 175m,
                SexCategory = "Male",
                TimeZoneId = "UTC",
                CreatedAtUtc = DateTime.UtcNow,
                UpdatedAtUtc = DateTime.UtcNow
            });
        }

        await db.SaveChangesAsync();
        _createdUserIds.Add(user.Id);
        return user;
    }

    [Fact]
    public async Task Concurrency_TestA_ConcurrentCoachAcceptance_AtCapacity29_OnlyOneSucceeds()
    {
        // Setup Coach with 29 active athletes
        var coach = await CreateTestUserAsync("Coach", "test_a");
        var traineeA = await CreateTestUserAsync("Trainee", "test_a1");
        var traineeB = await CreateTestUserAsync("Trainee", "test_a2");

        // Seed 29 active relationships for this coach
        await using (var db = CreateContext())
        {
            for (int i = 1; i <= 29; i++)
            {
                var filler = new ApplicationUser
                {
                    UserName = $"filler_a_{coach.Id}_{i}_{Guid.NewGuid():N}@test.com",
                    FullName = $"Filler Athlete {i}",
                    LockoutEnabled = true,
                    CreatedAtUtc = DateTime.UtcNow
                };
                db.Users.Add(filler);
                await db.SaveChangesAsync();
                _createdUserIds.Add(filler.Id);

                var rel = new CoachTraineeRelationship
                {
                    CoachId = coach.Id,
                    TraineeId = filler.Id,
                    Status = RelationshipStatus.Active,
                    StartedAtUtc = DateTime.UtcNow.AddDays(-i),
                    CreatedAtUtc = DateTime.UtcNow,
                    UpdatedAtUtc = DateTime.UtcNow
                };
                db.CoachTraineeRelationships.Add(rel);
                await db.SaveChangesAsync();
                _createdRelationshipIds.Add(rel.Id);
            }

            // Create pending requests for Trainee A and Trainee B
            var reqA = new CoachAssignmentRequest
            {
                CoachId = coach.Id,
                TraineeId = traineeA.Id,
                RequestType = AssignmentRequestType.InitialAssignment,
                Status = AssignmentRequestStatus.Pending,
                CreatedAtUtc = DateTime.UtcNow
            };
            var reqB = new CoachAssignmentRequest
            {
                CoachId = coach.Id,
                TraineeId = traineeB.Id,
                RequestType = AssignmentRequestType.InitialAssignment,
                Status = AssignmentRequestStatus.Pending,
                CreatedAtUtc = DateTime.UtcNow
            };
            db.CoachAssignmentRequests.AddRange(reqA, reqB);
            await db.SaveChangesAsync();
            _createdRequestIds.Add(reqA.Id);
            _createdRequestIds.Add(reqB.Id);
        }

        // Act: Concurrently accept both requests via two separate DbContext instances
        var barrier = new SemaphoreSlim(0, 2);
        var taskA = Task.Run(async () =>
        {
            await using var dbA = CreateContext();
            var serviceA = new CoachRelationshipService(dbA);
            barrier.Release();
            await Task.Yield();
            return await serviceA.AcceptAssignmentRequestAsync(coach.Id, _createdRequestIds[^2]);
        });

        var taskB = Task.Run(async () =>
        {
            await using var dbB = CreateContext();
            var serviceB = new CoachRelationshipService(dbB);
            barrier.Release();
            await Task.Yield();
            return await serviceB.AcceptAssignmentRequestAsync(coach.Id, _createdRequestIds[^1]);
        });

        var results = await Task.WhenAll(
            taskA.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException)),
            taskB.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException))
        );

        // Assert: Exactly one succeeds, exactly one fails with ConflictException
        var successCount = results.Count(r => r.Success);
        var conflictCount = results.Count(r => r.Exception is ConflictException ce && ce.Message.Contains("capacity"));

        Assert.Equal(1, successCount);
        Assert.Equal(1, conflictCount);

        // Verify database: coach has exactly 30 active athletes (NOT 31)
        await using (var dbVerify = CreateContext())
        {
            var finalActiveCount = await dbVerify.CoachTraineeRelationships
                .CountAsync(r => r.CoachId == coach.Id && r.Status == RelationshipStatus.Active);
            Assert.Equal(30, finalActiveCount);
        }
    }

    [Fact]
    public async Task Concurrency_TestB_CoachAcceptanceVsAdminAssignment_ExactlyOneActiveRelationship()
    {
        var coach = await CreateTestUserAsync("Coach", "test_b");
        var trainee = await CreateTestUserAsync("Trainee", "test_b");
        var admin = await CreateTestUserAsync("Admin", "test_b");

        int requestId;
        await using (var db = CreateContext())
        {
            var req = new CoachAssignmentRequest
            {
                CoachId = coach.Id,
                TraineeId = trainee.Id,
                RequestType = AssignmentRequestType.InitialAssignment,
                Status = AssignmentRequestStatus.Pending,
                CreatedAtUtc = DateTime.UtcNow
            };
            db.CoachAssignmentRequests.Add(req);
            await db.SaveChangesAsync();
            requestId = req.Id;
            _createdRequestIds.Add(requestId);
        }

        // Concurrently run Coach Acceptance and Admin Assignment
        var taskCoachAccept = Task.Run(async () =>
        {
            await using var db = CreateContext();
            var service = new CoachRelationshipService(db);
            return await service.AcceptAssignmentRequestAsync(coach.Id, requestId);
        });

        var taskAdminAssign = Task.Run(async () =>
        {
            await using var db = CreateContext();
            var service = new CoachRelationshipService(db);
            return await service.AdminAssignOrTransferAsync(admin.Id, new AdminAssignCoachDto
            {
                CoachId = coach.Id,
                TraineeId = trainee.Id,
                Notes = "Admin concurrent assignment test"
            });
        });

        var results = await Task.WhenAll(
            taskCoachAccept.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException)),
            taskAdminAssign.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException))
        );

        // Assert: At least one succeeded, exactly ONE active relationship exists for this trainee in DB
        await using (var dbVerify = CreateContext())
        {
            var activeRelationships = await dbVerify.CoachTraineeRelationships
                .Where(r => r.TraineeId == trainee.Id && r.Status == RelationshipStatus.Active)
                .ToListAsync();

            Assert.Single(activeRelationships);
            Assert.Equal(coach.Id, activeRelationships[0].CoachId);
            _createdRelationshipIds.Add(activeRelationships[0].Id);
        }
    }

    [Fact]
    public async Task Concurrency_TestC_AcceptVsCancel_DeterministicWinner_NoCorruptedState()
    {
        var coach = await CreateTestUserAsync("Coach", "test_c");
        var trainee = await CreateTestUserAsync("Trainee", "test_c");

        int requestId;
        await using (var db = CreateContext())
        {
            var req = new CoachAssignmentRequest
            {
                CoachId = coach.Id,
                TraineeId = trainee.Id,
                RequestType = AssignmentRequestType.InitialAssignment,
                Status = AssignmentRequestStatus.Pending,
                CreatedAtUtc = DateTime.UtcNow
            };
            db.CoachAssignmentRequests.Add(req);
            await db.SaveChangesAsync();
            requestId = req.Id;
            _createdRequestIds.Add(requestId);
        }

        // Concurrently run Coach Accept and Trainee Cancel
        var taskAccept = Task.Run(async () =>
        {
            await using var db = CreateContext();
            var service = new CoachRelationshipService(db);
            return await service.AcceptAssignmentRequestAsync(coach.Id, requestId);
        });

        var taskCancel = Task.Run(async () =>
        {
            await using var db = CreateContext();
            var service = new CoachRelationshipService(db);
            return await service.CancelAssignmentRequestAsync(trainee.Id, requestId);
        });

        var results = await Task.WhenAll(
            taskAccept.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException)),
            taskCancel.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException))
        );

        // Exactly one succeeded, one failed with a concurrency conflict (ConflictException or DbUpdateConcurrencyException)
        var successCount = results.Count(r => r.Success);
        var conflictCount = results.Count(r => r.Exception is ConflictException || r.Exception is DbUpdateConcurrencyException);

        Assert.Equal(1, successCount);
        Assert.Equal(1, conflictCount);

        // Verify request final state in DB is cleanly either Accepted or Cancelled
        await using (var dbVerify = CreateContext())
        {
            var req = await dbVerify.CoachAssignmentRequests.AsNoTracking().SingleAsync(r => r.Id == requestId);
            Assert.True(req.Status == AssignmentRequestStatus.Accepted || req.Status == AssignmentRequestStatus.Cancelled);

            if (req.Status == AssignmentRequestStatus.Accepted)
            {
                var rel = await dbVerify.CoachTraineeRelationships
                    .SingleAsync(r => r.CoachId == coach.Id && r.TraineeId == trainee.Id && r.Status == RelationshipStatus.Active);
                _createdRelationshipIds.Add(rel.Id);
            }
        }
    }

    [Fact]
    public async Task Concurrency_TestD_ComplaintConcurrentUpdates_AndRowVersionOptimisticConcurrency()
    {
        var coach = await CreateTestUserAsync("Coach", "test_d");
        var trainee = await CreateTestUserAsync("Trainee", "test_d");
        var admin = await CreateTestUserAsync("Admin", "test_d");

        // 1. Create Complaint
        int complaintId;
        await using (var db = CreateContext())
        {
            var complaint = new TraineeComplaint
            {
                TraineeId = trainee.Id,
                CoachId = coach.Id,
                Subject = "Initial Subject",
                Description = "Complaint for concurrency testing",
                Status = ComplaintStatus.Submitted,
                CreatedAtUtc = DateTime.UtcNow,
                UpdatedAtUtc = DateTime.UtcNow
            };
            db.TraineeComplaints.Add(complaint);
            await db.SaveChangesAsync();
            complaintId = complaint.Id;
            _createdComplaintIds.Add(complaintId);

            db.TraineeComplaintAuditEntries.Add(new TraineeComplaintAuditEntry
            {
                ComplaintId = complaintId,
                ActorId = trainee.Id,
                ActorRole = "Trainee",
                PreviousStatus = null,
                NewStatus = ComplaintStatus.Submitted,
                ActionType = ComplaintActionType.Submission,
                TimestampUtc = DateTime.UtcNow
            });
            await db.SaveChangesAsync();
        }

        // Part 1: Concurrent updates to complaint status (Submitted -> UnderReview)
        var taskAdmin1 = Task.Run(async () =>
        {
            await using var db1 = CreateContext();
            var service1 = new TraineeComplaintService(db1);
            return await service1.UpdateComplaintStatusAsync(admin.Id, complaintId, new UpdateComplaintStatusDto
            {
                NewStatus = ComplaintStatus.UnderReview,
                ResolutionNotes = "Investigation started by Admin 1"
            });
        });

        var taskAdmin2 = Task.Run(async () =>
        {
            await using var db2 = CreateContext();
            var service2 = new TraineeComplaintService(db2);
            return await service2.UpdateComplaintStatusAsync(admin.Id, complaintId, new UpdateComplaintStatusDto
            {
                NewStatus = ComplaintStatus.UnderReview,
                ResolutionNotes = "Investigation started by Admin 2"
            });
        });

        var results = await Task.WhenAll(
            taskAdmin1.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException)),
            taskAdmin2.ContinueWith(t => (Success: t.IsCompletedSuccessfully, Exception: t.Exception?.InnerException))
        );

        // One succeeded, other was rejected or handled cleanly
        Assert.Contains(results, r => r.Success);

        // Verify audit log has intact, append-only history with no lost records
        await using (var dbVerify = CreateContext())
        {
            var complaint = await dbVerify.TraineeComplaints.AsNoTracking().SingleAsync(c => c.Id == complaintId);
            Assert.Equal(ComplaintStatus.UnderReview, complaint.Status);

            var auditEntries = await dbVerify.TraineeComplaintAuditEntries
                .Where(a => a.ComplaintId == complaintId)
                .OrderBy(a => a.TimestampUtc)
                .ToListAsync();

            Assert.True(auditEntries.Count >= 2);
            Assert.Equal(ComplaintActionType.Submission, auditEntries[0].ActionType);
            Assert.Null(auditEntries[0].PreviousStatus);
            Assert.Equal(ComplaintStatus.Submitted, auditEntries[0].NewStatus);
        }

        // Part 2: Explicit RowVersion optimistic concurrency check on SQL Server
        // Using CoachAssignmentRequest which has a native SQL Server RowVersion / timestamp column
        int testRequestId;
        await using (var db = CreateContext())
        {
            var req = new CoachAssignmentRequest
            {
                CoachId = coach.Id,
                TraineeId = trainee.Id,
                RequestType = AssignmentRequestType.InitialAssignment,
                Status = AssignmentRequestStatus.Pending,
                Notes = "Original Note",
                CreatedAtUtc = DateTime.UtcNow
            };
            db.CoachAssignmentRequests.Add(req);
            await db.SaveChangesAsync();
            testRequestId = req.Id;
            _createdRequestIds.Add(testRequestId);
        }

        await using (var contextA = CreateContext())
        await using (var contextB = CreateContext())
        {
            var entityA = await contextA.CoachAssignmentRequests.SingleAsync(r => r.Id == testRequestId);
            var entityB = await contextB.CoachAssignmentRequests.SingleAsync(r => r.Id == testRequestId);

            Assert.Equal(entityA.RowVersion, entityB.RowVersion);

            // Context A updates and saves first -> succeeds and advances SQL Server timestamp/rowversion
            entityA.Notes = "Updated by Context A";
            await contextA.SaveChangesAsync();

            // Context B tries to update using stale RowVersion -> SQL Server detects mismatch -> throws DbUpdateConcurrencyException
            entityB.Notes = "Updated by Context B";
            var ex = await Assert.ThrowsAsync<DbUpdateConcurrencyException>(() => contextB.SaveChangesAsync());
            Assert.NotNull(ex);
        }
    }

    public async ValueTask DisposeAsync()
    {
        // Cleanup all records created in this test suite to leave MusclesHubDb perfectly clean
        try
        {
            await using var db = CreateContext();

            if (_createdComplaintIds.Any())
            {
                var auditEntries = await db.TraineeComplaintAuditEntries
                    .Where(a => _createdComplaintIds.Contains(a.ComplaintId))
                    .ToListAsync();
                db.TraineeComplaintAuditEntries.RemoveRange(auditEntries);

                var complaints = await db.TraineeComplaints
                    .Where(c => _createdComplaintIds.Contains(c.Id))
                    .ToListAsync();
                db.TraineeComplaints.RemoveRange(complaints);
                await db.SaveChangesAsync();
            }

            if (_createdRequestIds.Any())
            {
                var requests = await db.CoachAssignmentRequests
                    .Where(r => _createdRequestIds.Contains(r.Id))
                    .ToListAsync();
                db.CoachAssignmentRequests.RemoveRange(requests);
                await db.SaveChangesAsync();
            }

            if (_createdRelationshipIds.Any())
            {
                var rels = await db.CoachTraineeRelationships
                    .Where(r => _createdRelationshipIds.Contains(r.Id))
                    .ToListAsync();
                db.CoachTraineeRelationships.RemoveRange(rels);
                await db.SaveChangesAsync();
            }

            if (_createdUserIds.Any())
            {
                // Remove profiles first
                var coachProfiles = await db.CoachProfiles
                    .Where(p => _createdUserIds.Contains(p.CoachId))
                    .ToListAsync();
                db.CoachProfiles.RemoveRange(coachProfiles);

                var traineeProfiles = await db.TraineeProfiles
                    .Where(p => _createdUserIds.Contains(p.TraineeId))
                    .ToListAsync();
                db.TraineeProfiles.RemoveRange(traineeProfiles);

                var userRoles = await db.UserRoles
                    .Where(ur => _createdUserIds.Contains(ur.UserId))
                    .ToListAsync();
                db.UserRoles.RemoveRange(userRoles);

                var users = await db.Users
                    .Where(u => _createdUserIds.Contains(u.Id))
                    .ToListAsync();
                db.Users.RemoveRange(users);

                await db.SaveChangesAsync();
            }
        }
        catch
        {
            // Best effort cleanup
        }
    }
}
