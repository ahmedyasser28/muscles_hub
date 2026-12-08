using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Nutrition;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;
using Muscles_Hub.Services.Interfaces;
using Xunit;

namespace Muscles_Hub.Tests;

public sealed class NutritionTransferAuthorizationTests : IAsyncDisposable
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly ICoachAuthorizationService _coachAuth;
    private readonly NutritionService _nutritionService;

    public NutritionTransferAuthorizationTests()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: "NutritionTransferAuthTests_" + Guid.NewGuid().ToString("N"))
            .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        _context = new ApplicationDbContext(options);

        var store = new UserStore<ApplicationUser, IdentityRole<int>, ApplicationDbContext, int>(_context);
        var services = new ServiceCollection().BuildServiceProvider();
        _userManager = new UserManager<ApplicationUser>(
            store,
            Options.Create(new IdentityOptions()),
            new PasswordHasher<ApplicationUser>(),
            [new UserValidator<ApplicationUser>()],
            [new PasswordValidator<ApplicationUser>()],
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            services,
            NullLogger<UserManager<ApplicationUser>>.Instance);

        _coachAuth = new CoachAuthorizationService(_context, _userManager);
        _nutritionService = new NutritionService(_context, _userManager, _coachAuth);
    }

    private async Task SeedUsersAndRolesAsync()
    {
        _context.Roles.AddRange(
            new IdentityRole<int> { Id = 1, Name = "Coach", NormalizedName = "COACH" },
            new IdentityRole<int> { Id = 2, Name = "Trainee", NormalizedName = "TRAINEE" },
            new IdentityRole<int> { Id = 3, Name = "Admin", NormalizedName = "ADMIN" }
        );

        _context.Users.AddRange(
            new ApplicationUser { Id = 100, UserName = "coach1", NormalizedUserName = "COACH1", Email = "c1@test.com", FullName = "Old Coach" },
            new ApplicationUser { Id = 101, UserName = "coach2", NormalizedUserName = "COACH2", Email = "c2@test.com", FullName = "New Coach" },
            new ApplicationUser { Id = 102, UserName = "coach3", NormalizedUserName = "COACH3", Email = "c3@test.com", FullName = "Legacy Coach" },
            new ApplicationUser { Id = 103, UserName = "coach4", NormalizedUserName = "COACH4", Email = "c4@test.com", FullName = "Unlinked Coach" },
            new ApplicationUser { Id = 200, UserName = "trainee1", NormalizedUserName = "TRAINEE1", Email = "t1@test.com", FullName = "Trainee One" },
            new ApplicationUser { Id = 201, UserName = "trainee2", NormalizedUserName = "TRAINEE2", Email = "t2@test.com", FullName = "Legacy Trainee" }
        );

        _context.UserRoles.AddRange(
            new IdentityUserRole<int> { UserId = 100, RoleId = 1 },
            new IdentityUserRole<int> { UserId = 101, RoleId = 1 },
            new IdentityUserRole<int> { UserId = 102, RoleId = 1 },
            new IdentityUserRole<int> { UserId = 103, RoleId = 1 },
            new IdentityUserRole<int> { UserId = 200, RoleId = 2 },
            new IdentityUserRole<int> { UserId = 201, RoleId = 2 }
        );

        // Trainee 200 profile
        _context.TraineeProfiles.Add(new TraineeProfile
        {
            TraineeId = 200,
            DateOfBirth = new DateOnly(1995, 1, 1),
            HeightCm = 175m,
            SexCategory = "Male",
            TimeZoneId = "UTC",
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow
        });

        // Trainee 201 profile
        _context.TraineeProfiles.Add(new TraineeProfile
        {
            TraineeId = 201,
            DateOfBirth = new DateOnly(1998, 2, 2),
            HeightCm = 180m,
            SexCategory = "Male",
            TimeZoneId = "UTC",
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow
        });

        await _context.SaveChangesAsync();
    }

    [Fact]
    public async Task TransferredCoach_CannotAccessTraineeNutrition_EvenWithHistoricalCoachingPlan()
    {
        await SeedUsersAndRolesAsync();

        // 1. Previous Coach 100 has a historical CoachingPlan for Trainee 200
        var historicalPlan = new CoachingPlan
        {
            Id = 1,
            CoachId = 100,
            TraineeId = 200,
            Name = "Historical Coaching Plan",
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(-3)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(1)),
            Status = PlanStatus.Active
        };
        _context.CoachingPlans.Add(historicalPlan);

        // 2. Relationship for Coach 100 is marked Transferred
        _context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 100,
            TraineeId = 200,
            Status = RelationshipStatus.Transferred,
            StartedAtUtc = DateTime.UtcNow.AddMonths(-3),
            EndedAtUtc = DateTime.UtcNow.AddDays(-5)
        });

        // 3. New Coach 101 has Active relationship with Trainee 200
        _context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 101,
            TraineeId = 200,
            Status = RelationshipStatus.Active,
            StartedAtUtc = DateTime.UtcNow.AddDays(-5)
        });

        await _context.SaveChangesAsync();

        // Assert: Coach 100 cannot read profile
        var exProfile = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _nutritionService.GetTraineeProfileAsync(200, 100, "Coach"));
        Assert.Equal("Nutrition resource not found.", exProfile.Message);

        // Assert: Coach 100 cannot list assessments
        var exAssessments = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _nutritionService.GetAssessmentsAsync(200, 100, "Coach"));
        Assert.Equal("Nutrition resource not found.", exAssessments.Message);

        // Assert: Coach 100 cannot list plans
        var exPlans = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _nutritionService.GetPlansAsync(200, 100, "Coach"));
        Assert.Equal("Nutrition resource not found.", exPlans.Message);

        // Assert: Coach 100 cannot create a plan
        var exCreate = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _nutritionService.CreatePlanAsync(200, 100, "Coach", new CreateNutritionPlanDto
            {
                StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1)),
                TargetCalories = 2200m,
                ProteinGrams = 150m,
                FatGrams = 70m,
                CarbohydrateGrams = 200m
            }));
        Assert.Equal("Nutrition resource not found.", exCreate.Message);
    }

    [Fact]
    public async Task ActiveCoach_CanAccessTraineeNutrition_AfterTransfer()
    {
        await SeedUsersAndRolesAsync();

        // Previous Coach 100 transferred, New Coach 101 active
        _context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 100,
            TraineeId = 200,
            Status = RelationshipStatus.Transferred,
            StartedAtUtc = DateTime.UtcNow.AddMonths(-3),
            EndedAtUtc = DateTime.UtcNow.AddDays(-5)
        });

        _context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 101,
            TraineeId = 200,
            Status = RelationshipStatus.Active,
            StartedAtUtc = DateTime.UtcNow.AddDays(-5)
        });

        await _context.SaveChangesAsync();

        // Assert: Coach 101 can read profile
        var profile = await _nutritionService.GetTraineeProfileAsync(200, 101, "Coach");
        Assert.NotNull(profile);
        Assert.Equal(175m, profile.HeightCm);

        // Assert: Coach 101 can list plans
        var plans = await _nutritionService.GetPlansAsync(200, 101, "Coach");
        Assert.Empty(plans);
    }

    [Fact]
    public async Task HistoricalCoachingPlans_ArePreservedAndAttributedToOriginalCoach()
    {
        await SeedUsersAndRolesAsync();

        var plan = new CoachingPlan
        {
            Id = 55,
            CoachId = 100,
            TraineeId = 200,
            Name = "Preserved Historical Plan",
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(-4)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(-1)),
            Status = PlanStatus.Completed
        };
        _context.CoachingPlans.Add(plan);
        await _context.SaveChangesAsync();

        // Verify record is untouched in database
        var stored = await _context.CoachingPlans.AsNoTracking().FirstOrDefaultAsync(p => p.Id == 55);
        Assert.NotNull(stored);
        Assert.Equal(100, stored.CoachId);
        Assert.Equal(200, stored.TraineeId);
        Assert.Equal("Preserved Historical Plan", stored.Name);
    }

    [Fact]
    public async Task LegacyFallback_AllowsAccessWhenNoExplicitRelationshipExists()
    {
        await SeedUsersAndRolesAsync();

        // Coach 102 and Trainee 201 have NO record in CoachTraineeRelationships
        // But have an active CoachingPlan
        _context.CoachingPlans.Add(new CoachingPlan
        {
            Id = 77,
            CoachId = 102,
            TraineeId = 201,
            Name = "Legacy Plan",
            StartDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(-1)),
            EndDate = DateOnly.FromDateTime(DateTime.UtcNow.AddMonths(1)),
            Status = PlanStatus.Active
        });
        await _context.SaveChangesAsync();

        // Legacy fallback allows Coach 102 to access Trainee 201
        var profile = await _nutritionService.GetTraineeProfileAsync(201, 102, "Coach");
        Assert.NotNull(profile);
        Assert.Equal(180m, profile.HeightCm);
    }

    [Fact]
    public async Task UnlinkedCoach_CannotAccessTraineeWithActiveCoach()
    {
        await SeedUsersAndRolesAsync();

        // Trainee 200 has active Coach 101
        _context.CoachTraineeRelationships.Add(new CoachTraineeRelationship
        {
            CoachId = 101,
            TraineeId = 200,
            Status = RelationshipStatus.Active,
            StartedAtUtc = DateTime.UtcNow.AddDays(-5)
        });
        await _context.SaveChangesAsync();

        // Unlinked Coach 103 tries to access Trainee 200
        var ex = await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _nutritionService.GetTraineeProfileAsync(200, 103, "Coach"));
        Assert.Equal("Nutrition resource not found.", ex.Message);
    }

    public async ValueTask DisposeAsync()
    {
        await _context.DisposeAsync();
    }
}
