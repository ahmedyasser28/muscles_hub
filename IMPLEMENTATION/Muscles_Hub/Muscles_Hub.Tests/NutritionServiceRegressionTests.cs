using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Nutrition;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Tests;

public sealed class NutritionServiceRegressionTests
{
    [Fact]
    public async Task AssessmentCorrection_DoesNotRewriteHistoricalCalculationSnapshot_AndCancelledPlanAuthorizesCoach()
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        var assessmentDate = DateTime.UtcNow.AddDays(-10);
        fixture.Context.InBodyAssessments.Add(new InBodyAssessment
        {
            Id = 1, TraineeId = 2, WeightKg = 70m, DeviceReportedBmrKcal = 1500m,
            MeasuredAtUtc = assessmentDate, CreatedAtUtc = assessmentDate, UpdatedAtUtc = assessmentDate
        });
        fixture.Context.CoachingPlans.Add(new CoachingPlan
        {
            Id = 1, CoachId = 1, TraineeId = 2, Name = "Historical link", StartDate = DateOnly.FromDateTime(DateTime.Today.AddYears(-1)),
            EndDate = DateOnly.FromDateTime(DateTime.Today.AddYears(-1).AddMonths(1)), Status = PlanStatus.Cancelled
        });
        await fixture.Context.SaveChangesAsync();

        var result = await fixture.Service.CalculateAsync(2, 1, "Coach", new CalculateNutritionDto
        {
            InBodyAssessmentId = 1, ActivityFactor = 1.2m, GoalAdjustmentPercent = 0m,
            ProteinFactorGPerKg = 1.5m, FatFactorGPerKg = 0.8m
        });

        Assert.Equal(70m, result.WeightKg);
        Assert.Equal(assessmentDate, result.InBodyAssessmentMeasuredAtUtc);
        await fixture.Service.SaveTraineeProfileAsync(2, 2, "Trainee", new UpdateTraineeProfileDto
        {
            DateOfBirth = new DateOnly(1995, 5, 1), HeightCm = 173m
        });
        await fixture.Service.SaveAssessmentAsync(2, 1, 2, "Trainee", new InBodyAssessmentRequestDto
        {
            WeightKg = 82m, DeviceReportedBmrKcal = 1700m, MeasuredAtUtc = DateTime.UtcNow
        });

        var stored = await fixture.Context.NutritionCalculations.SingleAsync();
        var corrected = await fixture.Context.InBodyAssessments.SingleAsync();
        Assert.Equal(82m, corrected.WeightKg);
        Assert.Equal(70m, stored.WeightKg);
        Assert.Equal(1500m, stored.DeviceReportedBmrKcal);
        Assert.Equal(assessmentDate, stored.InBodyAssessmentMeasuredAtUtc);
        Assert.Equal(1, stored.CoachId);

        await fixture.Service.CalculateAsync(2, 1, "Coach", new CalculateNutritionDto
        {
            InBodyAssessmentId = 1, ActivityFactor = 1.2m, GoalAdjustmentPercent = 0m,
            ProteinFactorGPerKg = 1.5m, FatFactorGPerKg = 0.8m
        });
        var calculations = await fixture.Context.NutritionCalculations.OrderBy(c => c.Id).ToListAsync();
        Assert.Equal(2, calculations.Count);
        Assert.Equal(70m, calculations[0].WeightKg);
        Assert.Equal(82m, calculations[1].WeightKg);
        Assert.Equal(173m, (await fixture.Context.TraineeProfiles.SingleAsync()).HeightCm);
    }

    [Fact]
    public async Task StaleAssessment_RequiresExplicitCoachOverride_AndPersistsThatFact()
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        fixture.Context.InBodyAssessments.Add(new InBodyAssessment
        {
            Id = 1, TraineeId = 2, WeightKg = 70m, DeviceReportedBmrKcal = 1500m,
            MeasuredAtUtc = DateTime.UtcNow.AddDays(-61)
        });
        fixture.Context.CoachingPlans.Add(new CoachingPlan
        {
            Id = 1, CoachId = 1, TraineeId = 2, Name = "Relationship", StartDate = DateOnly.FromDateTime(DateTime.Today),
            EndDate = DateOnly.FromDateTime(DateTime.Today.AddDays(7)), Status = PlanStatus.Draft
        });
        await fixture.Context.SaveChangesAsync();

        var input = new CalculateNutritionDto
        {
            InBodyAssessmentId = 1, ActivityFactor = 1.2m, GoalAdjustmentPercent = 0m,
            ProteinFactorGPerKg = 1.5m, FatFactorGPerKg = 0.8m
        };
        var warning = await Assert.ThrowsAsync<InvalidOperationException>(() => fixture.Service.CalculateAsync(2, 1, "Coach", input));
        Assert.Contains("older than 60 days", warning.Message);
        Assert.Empty(await fixture.Context.NutritionCalculations.ToListAsync());

        input.ProceedWithStaleAssessment = true;
        var result = await fixture.Service.CalculateAsync(2, 1, "Coach", input);
        Assert.True(result.StaleAssessmentOverride);
        Assert.Contains("older than 60 days", result.Warning);
    }

    [Fact]
    public async Task AdminCannotWriteAssessment_EvenWhenOtherRoleClaimsCouldPermitIt()
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        await Assert.ThrowsAsync<ForbiddenException>(() => fixture.Service.SaveAssessmentAsync(2, 3, 3, "Admin", new InBodyAssessmentRequestDto
        {
            WeightKg = 70m, MeasuredAtUtc = DateTime.UtcNow
        }));
    }

    [Fact]
    public async Task AdminDeletionGuard_PreservesUsersReferencedByNutritionProfiles()
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        fixture.Context.TraineeProfiles.Add(new TraineeProfile { TraineeId = 2, DateOfBirth = new DateOnly(1995, 1, 1), HeightCm = 170m });
        await fixture.Context.SaveChangesAsync();

        var service = new AdminUserService(fixture.UserManager, fixture.Context);
        var result = await service.DeleteAccountAsync(2);
        Assert.Equal(AdminUserDeletionResult.HasRelatedRecords, result);
        Assert.NotNull(await fixture.Context.Users.FindAsync(2));
    }

    [Theory]
    [InlineData(0.3, -30)]
    [InlineData(2.0, 30)]
    public async Task CalculatorService_AcceptsApprovedFatAndGoalBoundaries(decimal fatFactor, decimal adjustment)
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        await SeedCalculatorAccessAsync(fixture);
        var result = await fixture.Service.CalculateAsync(2, 1, "Coach", new CalculateNutritionDto
        {
            InBodyAssessmentId = 1, ActivityFactor = 1.2m, GoalAdjustmentPercent = adjustment,
            ProteinFactorGPerKg = 1m, FatFactorGPerKg = fatFactor
        });
        Assert.True(result.TargetCalories > 0);
        Assert.Equal(adjustment, result.GoalAdjustmentPercent);
        Assert.Equal(fatFactor, result.FatFactorGPerKg);
    }

    [Theory]
    [InlineData(0.29, 0)]
    [InlineData(2.01, 0)]
    [InlineData(0.8, -30.01)]
    [InlineData(0.8, 30.01)]
    public async Task CalculatorService_RejectsValuesOutsideApprovedLimits(decimal fatFactor, decimal adjustment)
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        await SeedCalculatorAccessAsync(fixture);
        await Assert.ThrowsAsync<ArgumentException>(() => fixture.Service.CalculateAsync(2, 1, "Coach", new CalculateNutritionDto
        {
            InBodyAssessmentId = 1, ActivityFactor = 1.2m, GoalAdjustmentPercent = adjustment,
            ProteinFactorGPerKg = 1m, FatFactorGPerKg = fatFactor
        }));
        Assert.Empty(await fixture.Context.NutritionCalculations.ToListAsync());
    }

    [Fact]
    public void LocalDate_UsesTraineeTimezoneAtUtcDateBoundaryAndDefaultsToUtc()
    {
        var instant = new DateTime(2026, 1, 1, 22, 30, 0, DateTimeKind.Utc);
        Assert.Equal(new DateOnly(2026, 1, 1), NutritionTimeZonePolicy.LocalDate(instant, "UTC"));
        Assert.Equal(new DateOnly(2026, 1, 2), NutritionTimeZonePolicy.LocalDate(instant, "Africa/Cairo"));
        Assert.Equal(NutritionTimeZonePolicy.LocalDate(instant, "UTC"), NutritionTimeZonePolicy.LocalDate(instant, null));
    }

    [Fact]
    public void LocalDate_HandlesDaylightSavingTransitionAndRejectsInvalidZone()
    {
        var before = new DateTime(2026, 3, 8, 6, 59, 0, DateTimeKind.Utc);
        var after = new DateTime(2026, 3, 8, 7, 1, 0, DateTimeKind.Utc);
        Assert.Equal(new DateOnly(2026, 3, 8), NutritionTimeZonePolicy.LocalDate(before, "America/New_York"));
        Assert.Equal(new DateOnly(2026, 3, 8), NutritionTimeZonePolicy.LocalDate(after, "America/New_York"));
        Assert.Throws<ArgumentException>(() => NutritionTimeZonePolicy.Resolve("Not/A_Real_Zone"));
        Assert.Throws<ArgumentException>(() => NutritionTimeZonePolicy.Resolve("Eastern Standard Time"));
    }

    [Fact]
    public void ChangingTimezoneChangesCalendarDateInterpretationWithoutChangingPlanDate()
    {
        var instant = new DateTime(2026, 1, 1, 22, 30, 0, DateTimeKind.Utc);
        var storedStart = new DateOnly(2026, 1, 2);
        var utcDate = NutritionTimeZonePolicy.LocalDate(instant, "UTC");
        var cairoDate = NutritionTimeZonePolicy.LocalDate(instant, "Africa/Cairo");
        Assert.False(NutritionTimeZonePolicy.IsCurrentlyValid("Active", storedStart, null, utcDate));
        Assert.True(NutritionTimeZonePolicy.IsCurrentlyValid("Active", storedStart, null, cairoDate));
        Assert.Equal(new DateOnly(2026, 1, 2), storedStart);
    }

    [Fact]
    public void ActivePlanValidity_IsInclusiveAndTracksTimezoneDateWithoutChangingStoredDates()
    {
        var start = new DateOnly(2026, 1, 2);
        var end = new DateOnly(2026, 1, 5);
        Assert.False(NutritionTimeZonePolicy.IsCurrentlyValid("Active", start, end, new DateOnly(2026, 1, 1)));
        Assert.True(NutritionTimeZonePolicy.IsCurrentlyValid("Active", start, end, start));
        Assert.True(NutritionTimeZonePolicy.IsCurrentlyValid("Active", start, end, end));
        Assert.False(NutritionTimeZonePolicy.IsCurrentlyValid("Active", start, end, end.AddDays(1)));
        Assert.False(NutritionTimeZonePolicy.IsCurrentlyValid("Cancelled", start, end, start));
    }

    [Fact]
    public async Task ProfileTimezone_CanBeChangedAndInvalidIanaIdIsRejected()
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        var saved = await fixture.Service.SaveTraineeProfileAsync(2, 2, "Trainee", new UpdateTraineeProfileDto
        {
            DateOfBirth = new DateOnly(1995, 5, 1), HeightCm = 173m, TimeZoneId = "Africa/Cairo"
        });
        Assert.Equal("Africa/Cairo", saved.TimeZoneId);

        await Assert.ThrowsAsync<ArgumentException>(() => fixture.Service.SaveTraineeProfileAsync(2, 2, "Trainee", new UpdateTraineeProfileDto
        {
            DateOfBirth = new DateOnly(1995, 5, 1), HeightCm = 173m, TimeZoneId = "Invalid/Zone"
        }));
        Assert.Equal("Africa/Cairo", (await fixture.Context.TraineeProfiles.SingleAsync()).TimeZoneId);
    }

    [Fact]
    public async Task PlanLifecycle_UsesTraineeLocalDateForFutureAndSameDayReplacement()
    {
        await using var fixture = await NutritionFixture.CreateAsync();
        fixture.Context.CoachingPlans.Add(new CoachingPlan
        {
            Id = 1, CoachId = 1, TraineeId = 2, Name = "Linked", Status = PlanStatus.Cancelled
        });
        fixture.Context.TraineeProfiles.Add(new TraineeProfile
        {
            TraineeId = 2, DateOfBirth = new DateOnly(1995, 1, 1), HeightCm = 170m, TimeZoneId = "Africa/Cairo"
        });
        await fixture.Context.SaveChangesAsync();
        var localToday = NutritionTimeZonePolicy.LocalDate(DateTime.UtcNow, "Africa/Cairo");

        var original = await fixture.Service.CreatePlanAsync(2, 1, "Coach", new CreateNutritionPlanDto
        {
            StartDate = localToday, EndDate = localToday.AddDays(10), TargetCalories = 2000m,
            ProteinGrams = 100m, FatGrams = 60m, CarbohydrateGrams = 250m
        });
        var future = await fixture.Service.CreatePlanAsync(2, 1, "Coach", new CreateNutritionPlanDto
        {
            StartDate = localToday.AddDays(3), TargetCalories = 2100m, ProteinGrams = 110m,
            FatGrams = 65m, CarbohydrateGrams = 260m, ReplacesNutritionPlanId = original.Id
        });
        var storedOriginal = await fixture.Context.NutritionPlans.FindAsync(original.Id);
        Assert.Equal("Scheduled", future.Status);
        Assert.Equal(localToday.AddDays(2), storedOriginal!.EndDate);

        var sameDay = await fixture.Service.CreatePlanAsync(2, 1, "Coach", new CreateNutritionPlanDto
        {
            StartDate = localToday, TargetCalories = 2200m, ProteinGrams = 120m,
            FatGrams = 70m, CarbohydrateGrams = 270m, ReplacesNutritionPlanId = original.Id
        });
        Assert.Equal("Cancelled", (await fixture.Context.NutritionPlans.FindAsync(original.Id))!.Status.ToString());
        Assert.Equal(original.Id, sameDay.ReplacesNutritionPlanId);
        Assert.Equal("Active", sameDay.Status);
    }

    private static async Task SeedCalculatorAccessAsync(NutritionFixture fixture)
    {
        fixture.Context.InBodyAssessments.Add(new InBodyAssessment
        {
            Id = 1, TraineeId = 2, WeightKg = 70m, DeviceReportedBmrKcal = 1500m, MeasuredAtUtc = DateTime.UtcNow
        });
        fixture.Context.CoachingPlans.Add(new CoachingPlan
        {
            Id = 1, CoachId = 1, TraineeId = 2, Name = "Linked", Status = PlanStatus.Draft
        });
        await fixture.Context.SaveChangesAsync();
    }

    private sealed class NutritionFixture : IAsyncDisposable
    {
        public ApplicationDbContext Context { get; }
        public UserManager<ApplicationUser> UserManager { get; }
        public NutritionService Service { get; }

        private NutritionFixture(ApplicationDbContext context, UserManager<ApplicationUser> users)
        {
            Context = context;
            UserManager = users;
            var coachAuth = new CoachAuthorizationService(context, users);
            Service = new NutritionService(context, users, coachAuth);
        }

        public static async Task<NutritionFixture> CreateAsync()
        {
            var options = new DbContextOptionsBuilder<ApplicationDbContext>().UseInMemoryDatabase(Guid.NewGuid().ToString())
                .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning)).Options;
            var context = new ApplicationDbContext(options);
            context.Roles.AddRange(
                new IdentityRole<int> { Id = 1, Name = "Coach", NormalizedName = "COACH" },
                new IdentityRole<int> { Id = 2, Name = "Trainee", NormalizedName = "TRAINEE" },
                new IdentityRole<int> { Id = 3, Name = "Admin", NormalizedName = "ADMIN" });
            context.Users.AddRange(
                new ApplicationUser { Id = 1, UserName = "coach", NormalizedUserName = "COACH", Email = "coach@example.test", NormalizedEmail = "COACH@EXAMPLE.TEST" },
                new ApplicationUser { Id = 2, UserName = "trainee", NormalizedUserName = "TRAINEE", Email = "trainee@example.test", NormalizedEmail = "TRAINEE@EXAMPLE.TEST" },
                new ApplicationUser { Id = 3, UserName = "admin", NormalizedUserName = "ADMIN", Email = "admin@example.test", NormalizedEmail = "ADMIN@EXAMPLE.TEST" });
            context.UserRoles.AddRange(
                new IdentityUserRole<int> { UserId = 1, RoleId = 1 },
                new IdentityUserRole<int> { UserId = 2, RoleId = 2 },
                new IdentityUserRole<int> { UserId = 3, RoleId = 3 });
            await context.SaveChangesAsync();
            var store = new UserStore<ApplicationUser, IdentityRole<int>, ApplicationDbContext, int>(context);
            var users = new UserManager<ApplicationUser>(store, Options.Create(new IdentityOptions()),
                new PasswordHasher<ApplicationUser>(), [new UserValidator<ApplicationUser>()], [new PasswordValidator<ApplicationUser>()],
                new UpperInvariantLookupNormalizer(), new IdentityErrorDescriber(), new ServiceCollection().BuildServiceProvider(),
                NullLogger<UserManager<ApplicationUser>>.Instance);
            return new NutritionFixture(context, users);
        }

        public ValueTask DisposeAsync() => Context.DisposeAsync();
    }
}
