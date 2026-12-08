using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Relationships;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;
using Xunit;

namespace Muscles_Hub.Tests;

public class CoachTraineeRelationshipTests
{
    private ApplicationDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: dbName)
            .Options;

        return new ApplicationDbContext(options);
    }

    [Fact]
    public async Task CoachAuthorization_ExplicitActiveRelationship_ReturnsTrue()
    {
        using var context = CreateInMemoryContext(nameof(CoachAuthorization_ExplicitActiveRelationship_ReturnsTrue));

        var coach = new ApplicationUser { Id = 101, UserName = "coach1", FullName = "Coach 1" };
        var trainee = new ApplicationUser { Id = 201, UserName = "trainee1", FullName = "Trainee 1" };
        var role = new IdentityRole<int> { Id = 1, Name = "Coach", NormalizedName = "COACH" };
        var userRole = new IdentityUserRole<int> { UserId = 101, RoleId = 1 };

        context.Users.AddRange(coach, trainee);
        context.Roles.Add(role);
        context.UserRoles.Add(userRole);

        context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 101,
            TraineeId = 201,
            Status = RelationshipStatus.Active,
            StartedAtUtc = DateTime.UtcNow
        });
        await context.SaveChangesAsync();

        var service = new CoachAuthorizationService(context, null!);
        var isAuthorized = await service.IsCoachAuthorizedForTraineeAsync(101, 201);

        Assert.True(isAuthorized);
    }

    [Fact]
    public async Task CoachAuthorization_TransferredRelationship_ReturnsFalse_EvenWithLegacyPlan()
    {
        using var context = CreateInMemoryContext(nameof(CoachAuthorization_TransferredRelationship_ReturnsFalse_EvenWithLegacyPlan));

        var coach = new ApplicationUser { Id = 102, UserName = "coach2", FullName = "Coach 2" };
        var trainee = new ApplicationUser { Id = 202, UserName = "trainee2", FullName = "Trainee 2" };
        var role = new IdentityRole<int> { Id = 1, Name = "Coach", NormalizedName = "COACH" };
        var userRole = new IdentityUserRole<int> { UserId = 102, RoleId = 1 };

        context.Users.AddRange(coach, trainee);
        context.Roles.Add(role);
        context.UserRoles.Add(userRole);

        // Previous coach relationship is Transferred
        context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 102,
            TraineeId = 202,
            Status = RelationshipStatus.Transferred,
            StartedAtUtc = DateTime.UtcNow.AddMonths(-2),
            EndedAtUtc = DateTime.UtcNow.AddDays(-10)
        });

        // Legacy CoachingPlan still exists with Coach 102
        context.CoachingPlans.Add(new CoachingPlan
        {
            CoachId = 102,
            TraineeId = 202,
            Name = "Historical Plan",
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(-2)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(1)),
            Status = PlanStatus.Active
        });

        await context.SaveChangesAsync();

        var service = new CoachAuthorizationService(context, null!);
        var isAuthorized = await service.IsCoachAuthorizedForTraineeAsync(102, 202);

        // Tier 1 dictates: Transferred -> strictly DENIED (cannot fall back to legacy plan)
        Assert.False(isAuthorized);
    }

    [Fact]
    public async Task CoachAuthorization_LegacyFallback_WhenNoExplicitRelationship_ReturnsTrue()
    {
        using var context = CreateInMemoryContext(nameof(CoachAuthorization_LegacyFallback_WhenNoExplicitRelationship_ReturnsTrue));

        var coach = new ApplicationUser { Id = 103, UserName = "coach3", FullName = "Coach 3" };
        var trainee = new ApplicationUser { Id = 203, UserName = "trainee3", FullName = "Trainee 3" };
        var role = new IdentityRole<int> { Id = 1, Name = "Coach", NormalizedName = "COACH" };
        var userRole = new IdentityUserRole<int> { UserId = 103, RoleId = 1 };

        context.Users.AddRange(coach, trainee);
        context.Roles.Add(role);
        context.UserRoles.Add(userRole);

        // No record in CoachTraineeRelationships, but CoachingPlan exists
        context.CoachingPlans.Add(new CoachingPlan
        {
            CoachId = 103,
            TraineeId = 203,
            Name = "Unmigrated Legacy Plan",
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(-1)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(1)),
            Status = PlanStatus.Active
        });

        await context.SaveChangesAsync();

        var service = new CoachAuthorizationService(context, null!);
        var isAuthorized = await service.IsCoachAuthorizedForTraineeAsync(103, 203);

        Assert.True(isAuthorized);
    }

    [Fact]
    public async Task SubmitRequest_WhenTraineeHasPendingRequest_ThrowsConflictException()
    {
        using var context = CreateInMemoryContext(nameof(SubmitRequest_WhenTraineeHasPendingRequest_ThrowsConflictException));

        var trainee = new ApplicationUser { Id = 301, FullName = "Athlete 1" };
        var coach = new ApplicationUser { Id = 401, FullName = "Coach 1" };
        var traineeRole = new IdentityRole<int> { Id = 1, Name = "Trainee" };
        var coachRole = new IdentityRole<int> { Id = 2, Name = "Coach" };

        context.Users.AddRange(trainee, coach);
        context.Roles.AddRange(traineeRole, coachRole);
        context.UserRoles.Add(new IdentityUserRole<int> { UserId = 301, RoleId = 1 });
        context.UserRoles.Add(new IdentityUserRole<int> { UserId = 401, RoleId = 2 });

        context.CoachAssignmentRequests.Add(new CoachAssignmentRequest
        {
            TraineeId = 301,
            CoachId = 401,
            Status = AssignmentRequestStatus.Pending,
            CreatedAtUtc = DateTime.UtcNow
        });
        await context.SaveChangesAsync();

        var service = new CoachRelationshipService(context);
        await Assert.ThrowsAsync<ConflictException>(() =>
            service.SubmitAssignmentRequestAsync(301, new CreateAssignmentRequestDto { CoachId = 401 }));
    }

    [Fact]
    public async Task SubmitRequest_WhenCoachAtCapacity30_ThrowsConflictException()
    {
        using var context = CreateInMemoryContext(nameof(SubmitRequest_WhenCoachAtCapacity30_ThrowsConflictException));

        var trainee = new ApplicationUser { Id = 302, FullName = "Athlete 2" };
        var coach = new ApplicationUser { Id = 402, FullName = "Coach 2" };
        var traineeRole = new IdentityRole<int> { Id = 1, Name = "Trainee" };
        var coachRole = new IdentityRole<int> { Id = 2, Name = "Coach" };

        context.Users.AddRange(trainee, coach);
        context.Roles.AddRange(traineeRole, coachRole);
        context.UserRoles.Add(new IdentityUserRole<int> { UserId = 302, RoleId = 1 });
        context.UserRoles.Add(new IdentityUserRole<int> { UserId = 402, RoleId = 2 });

        // Add 30 active trainees for Coach 402
        for (int i = 1; i <= 30; i++)
        {
            context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
            {
                CoachId = 402,
                TraineeId = 1000 + i,
                Status = RelationshipStatus.Active,
                StartedAtUtc = DateTime.UtcNow
            });
        }
        await context.SaveChangesAsync();

        var service = new CoachRelationshipService(context);
        await Assert.ThrowsAsync<ConflictException>(() =>
            service.SubmitAssignmentRequestAsync(302, new CreateAssignmentRequestDto { CoachId = 402 }));
    }
}
