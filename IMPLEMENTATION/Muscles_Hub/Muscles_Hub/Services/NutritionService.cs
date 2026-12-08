using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Nutrition;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public sealed class NutritionService : INutritionService
{
    private static readonly decimal[] ActivityFactors = [1.2m, 1.375m, 1.5m, 1.725m, 1.9m];
    private readonly ApplicationDbContext _db;
    private readonly UserManager<ApplicationUser> _users;
    private readonly ICoachAuthorizationService _coachAuth;

    public NutritionService(ApplicationDbContext db, UserManager<ApplicationUser> users, ICoachAuthorizationService coachAuth)
    {
        _db = db;
        _users = users;
        _coachAuth = coachAuth;
    }

    private async Task<bool> HasRoleAsync(int userId, string role)
    {
        var user = await _users.FindByIdAsync(userId.ToString());
        return user != null && await _users.IsInRoleAsync(user, role);
    }

    private async Task EnsureReadAsync(int traineeId, int actorId, string role)
    {
        if (actorId == traineeId || await HasRoleAsync(actorId, "Admin")) return;
        if (await _coachAuth.IsCoachAuthorizedForTraineeAsync(actorId, traineeId)) return;
        throw new KeyNotFoundException("Nutrition resource not found.");
    }

    private async Task EnsureWriteAsync(int traineeId, int actorId, string role)
    {
        if (await HasRoleAsync(actorId, "Admin")) throw new ForbiddenException("Admins have read-only access to nutrition data.");
        if (actorId == traineeId && await HasRoleAsync(actorId, "Trainee")) return;
        if (await _coachAuth.IsCoachAuthorizedForTraineeAsync(actorId, traineeId)) return;
        throw new KeyNotFoundException("Nutrition resource not found.");
    }

    private async Task EnsureCoachAsync(int traineeId, int actorId)
    {
        if (await HasRoleAsync(actorId, "Admin")) throw new ForbiddenException("Admins have read-only access to nutrition data.");
        if (await _coachAuth.IsCoachAuthorizedForTraineeAsync(actorId, traineeId)) return;
        throw new KeyNotFoundException("Nutrition resource not found.");
    }

    private async Task EnsureCoachOwnProfileAsync(int coachId, int actorId)
    {
        if (await HasRoleAsync(actorId, "Admin")) throw new ForbiddenException("Admins have read-only access to nutrition data.");
        if (coachId == actorId && await HasRoleAsync(actorId, "Coach")) return;
        throw new KeyNotFoundException("Coach profile not found.");
    }

    public async Task<TraineeProfileResponseDto> GetTraineeProfileAsync(int traineeId, int actorId, string role)
    {
        await EnsureReadAsync(traineeId, actorId, role);
        var p = await _db.TraineeProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.TraineeId == traineeId)
            ?? throw new KeyNotFoundException("Trainee profile not found.");
        return ToDto(p);
    }

    public async Task<TraineeProfileResponseDto> SaveTraineeProfileAsync(int traineeId, int actorId, string role, UpdateTraineeProfileDto dto)
    {
        if (await HasRoleAsync(actorId, "Admin") || actorId != traineeId || !await HasRoleAsync(actorId, "Trainee"))
            throw new ForbiddenException("Only the trainee can edit their profile.");
        if (dto.DateOfBirth == default) throw new ArgumentException("Date of birth is required.");
        if (dto.DateOfBirth >= DateOnly.FromDateTime(DateTime.Today)) throw new ArgumentException("Date of birth must be in the past.");
        var profile = await _db.TraineeProfiles.FirstOrDefaultAsync(x => x.TraineeId == traineeId);
        var requestedTimeZone = string.IsNullOrWhiteSpace(dto.TimeZoneId) ? profile?.TimeZoneId ?? "UTC" : dto.TimeZoneId.Trim();
        _ = NutritionTimeZonePolicy.Resolve(requestedTimeZone);
        if (profile == null)
        {
            profile = new TraineeProfile { TraineeId = traineeId, TimeZoneId = NutritionTimeZonePolicy.DefaultTimeZoneId, CreatedAtUtc = DateTime.UtcNow };
            _db.TraineeProfiles.Add(profile);
        }
        profile.DateOfBirth = dto.DateOfBirth;
        profile.HeightCm = dto.HeightCm;
        profile.SexCategory = dto.SexCategory?.Trim();
        profile.TimeZoneId = requestedTimeZone;
        profile.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return ToDto(profile);
    }

    public async Task<TraineeProfileResponseDto> CreateTraineeProfileAsync(int actorId, string role, UpdateTraineeProfileDto dto)
    {
        if (await HasRoleAsync(actorId, "Admin"))
            throw new ForbiddenException("Admins cannot create a trainee profile.");
        if (!await HasRoleAsync(actorId, "Trainee"))
            throw new ForbiddenException("Only users with the Trainee role can create a trainee profile.");

        var exists = await _db.TraineeProfiles.AnyAsync(x => x.TraineeId == actorId);
        if (exists)
            throw new ConflictException("A trainee profile already exists for this account.");

        if (dto.DateOfBirth == default) throw new ArgumentException("Date of birth is required.");
        if (dto.DateOfBirth >= DateOnly.FromDateTime(DateTime.Today)) throw new ArgumentException("Date of birth must be in the past.");
        if (dto.HeightCm <= 0) throw new ArgumentException("Height must be positive.");

        var requestedTimeZone = string.IsNullOrWhiteSpace(dto.TimeZoneId) ? NutritionTimeZonePolicy.DefaultTimeZoneId : dto.TimeZoneId.Trim();
        _ = NutritionTimeZonePolicy.Resolve(requestedTimeZone);

        var profile = new TraineeProfile
        {
            TraineeId = actorId,
            DateOfBirth = dto.DateOfBirth,
            HeightCm = dto.HeightCm,
            SexCategory = dto.SexCategory?.Trim(),
            TimeZoneId = requestedTimeZone,
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow
        };

        _db.TraineeProfiles.Add(profile);
        await _db.SaveChangesAsync();
        return ToDto(profile);
    }

    public async Task<CoachProfileResponseDto> GetCoachProfileAsync(int coachId, int actorId, string role)
    {
        var isAdmin = await HasRoleAsync(actorId, "Admin");
        if (!isAdmin && (coachId != actorId || !await HasRoleAsync(actorId, "Coach")))
            throw new KeyNotFoundException("Coach profile not found.");
        var p = await _db.CoachProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.CoachId == coachId)
            ?? throw new KeyNotFoundException("Coach profile not found.");
        return ToDto(p);
    }

    public async Task<CoachProfileResponseDto> CreateCoachProfileAsync(int actorId, string role, UpdateCoachProfileDto dto)
    {
        if (await HasRoleAsync(actorId, "Admin"))
            throw new ForbiddenException("Admins cannot create a coach profile.");
        if (!await HasRoleAsync(actorId, "Coach"))
            throw new ForbiddenException("Only users with the Coach role can create a coach profile.");

        var exists = await _db.CoachProfiles.AnyAsync(x => x.CoachId == actorId);
        if (exists)
            throw new ConflictException("A coach profile already exists for this account.");

        var profile = new CoachProfile
        {
            CoachId = actorId,
            ProfessionalTitle = dto.ProfessionalTitle?.Trim(),
            Bio = dto.Bio?.Trim(),
            Qualifications = dto.Qualifications?.Trim(),
            Specialties = dto.Specialties?.Trim(),
            CreatedAtUtc = DateTime.UtcNow,
            UpdatedAtUtc = DateTime.UtcNow
        };

        _db.CoachProfiles.Add(profile);
        await _db.SaveChangesAsync();
        return ToDto(profile);
    }

    public async Task<CoachProfileResponseDto> SaveCoachProfileAsync(int coachId, int actorId, string role, UpdateCoachProfileDto dto)
    {
        await EnsureCoachOwnProfileAsync(coachId, actorId);
        var profile = await _db.CoachProfiles.FirstOrDefaultAsync(x => x.CoachId == coachId);
        if (profile == null)
        {
            profile = new CoachProfile { CoachId = coachId, CreatedAtUtc = DateTime.UtcNow };
            _db.CoachProfiles.Add(profile);
        }
        profile.ProfessionalTitle = dto.ProfessionalTitle?.Trim();
        profile.Bio = dto.Bio?.Trim();
        profile.Qualifications = dto.Qualifications?.Trim();
        profile.Specialties = dto.Specialties?.Trim();
        profile.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return ToDto(profile);
    }

    public async Task<object> GetMyProfileAsync(int actorId, string role)
    {
        if (await HasRoleAsync(actorId, "Coach"))
        {
            var coachProfile = await _db.CoachProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.CoachId == actorId);
            if (coachProfile != null) return ToDto(coachProfile);

            throw new KeyNotFoundException("Coach profile not found.");
        }

        if (await HasRoleAsync(actorId, "Trainee"))
        {
            var traineeProfile = await _db.TraineeProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.TraineeId == actorId);
            if (traineeProfile == null) throw new KeyNotFoundException("Trainee profile not found.");
            return ToDto(traineeProfile);
        }

        throw new KeyNotFoundException("Profile not found for this account.");
    }

    public async Task<IReadOnlyList<InBodyAssessmentResponseDto>> GetAssessmentsAsync(int traineeId, int actorId, string role)
    {
        await EnsureReadAsync(traineeId, actorId, role);
        return await _db.InBodyAssessments.AsNoTracking().Where(x => x.TraineeId == traineeId)
            .OrderByDescending(x => x.MeasuredAtUtc).Select(x => ToDto(x)).ToListAsync();
    }

    public async Task<InBodyAssessmentResponseDto> SaveAssessmentAsync(int traineeId, int? assessmentId, int actorId, string role, InBodyAssessmentRequestDto dto)
    {
        await EnsureWriteAsync(traineeId, actorId, role);
        if (dto.MeasuredAtUtc == default) throw new ArgumentException("MeasuredAtUtc is required.");
        var assessment = assessmentId.HasValue
            ? await _db.InBodyAssessments.FirstOrDefaultAsync(x => x.Id == assessmentId && x.TraineeId == traineeId)
                ?? throw new KeyNotFoundException("InBody assessment not found.")
            : new InBodyAssessment { TraineeId = traineeId, CreatedAtUtc = DateTime.UtcNow };
        assessment.WeightKg = dto.WeightKg;
        assessment.BodyFatPercentage = dto.BodyFatPercentage;
        assessment.FatMassKg = dto.FatMassKg;
        assessment.SkeletalMuscleMassKg = dto.SkeletalMuscleMassKg;
        assessment.Bmi = dto.Bmi;
        assessment.VisceralFatScore = dto.VisceralFatScore;
        assessment.TotalBodyWaterKg = dto.TotalBodyWaterKg;
        assessment.DeviceReportedBmrKcal = dto.DeviceReportedBmrKcal;
        if (dto.MeasuredAtUtc.Kind != DateTimeKind.Utc) throw new ArgumentException("MeasuredAtUtc must include a UTC designator (Z).");
        assessment.MeasuredAtUtc = dto.MeasuredAtUtc;
        assessment.RecordedByCoachId = await HasRoleAsync(actorId, "Coach") ? actorId : null;
        assessment.UpdatedAtUtc = DateTime.UtcNow;
        if (!assessmentId.HasValue) _db.InBodyAssessments.Add(assessment);
        await _db.SaveChangesAsync();
        return ToDto(assessment);
    }

    public async Task<CalculationResultDto> CalculateAsync(int traineeId, int actorId, string role, CalculateNutritionDto dto)
    {
        await EnsureCoachAsync(traineeId, actorId);
        if (!ActivityFactors.Contains(dto.ActivityFactor)) throw new ArgumentException("ActivityFactor must be one of 1.2, 1.375, 1.5, 1.725, or 1.9.");
        if (dto.ProteinFactorGPerKg is < 1m or > 3m) throw new ArgumentException("Protein factor must be between 1.0 and 3.0 g/kg.");
        if (dto.FatFactorGPerKg is < 0.3m or > 2.0m) throw new ArgumentException("Fat factor must be between 0.3 and 2.0 g/kg.");
        if (dto.GoalAdjustmentPercent is < -30m or > 30m)
            throw new ArgumentException("Goal adjustment must be between -30 and +30 percent.");
        if (decimal.Round(dto.GoalAdjustmentPercent, 2) != dto.GoalAdjustmentPercent || decimal.Round(dto.FatFactorGPerKg, 2) != dto.FatFactorGPerKg)
            throw new ArgumentException("Goal adjustment and fat factor support at most two decimal places.");
        var assessment = await _db.InBodyAssessments.AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == dto.InBodyAssessmentId && x.TraineeId == traineeId)
            ?? throw new KeyNotFoundException("InBody assessment not found.");
        if (assessment.WeightKg <= 0 || assessment.DeviceReportedBmrKcal is not > 0)
            throw new ArgumentException("A positive weight and device-reported BMR are required; estimated BMR is not used.");
        var now = DateTime.UtcNow;
        var warning = assessment.MeasuredAtUtc < now.AddDays(-60) ? "Assessment is older than 60 days." : null;
        if (warning != null && !dto.ProceedWithStaleAssessment) throw new InvalidOperationException(warning + " Set ProceedWithStaleAssessment to true to continue.");
        var values = NutritionCalculator.Calculate(assessment.WeightKg, assessment.DeviceReportedBmrKcal.Value,
            dto.ActivityFactor, dto.GoalAdjustmentPercent, dto.ProteinFactorGPerKg, dto.FatFactorGPerKg);
        if (values.TdeeKcal > 9_999_999.99m || values.TargetCalories > 9_999_999.99m
            || values.ProteinGrams > 999_999.99m || values.FatGrams > 999_999.99m || values.CarbohydrateGrams > 999_999.99m)
            throw new ArgumentException("Calculated values exceed the database storage precision; reduce the inputs.");
        var calculation = new NutritionCalculation
        {
            TraineeId = traineeId, CoachId = actorId, InBodyAssessmentId = assessment.Id,
            InBodyAssessmentMeasuredAtUtc = assessment.MeasuredAtUtc,
            StaleAssessmentOverride = warning != null && dto.ProceedWithStaleAssessment,
            WeightKg = assessment.WeightKg, DeviceReportedBmrKcal = assessment.DeviceReportedBmrKcal.Value,
            ActivityFactor = dto.ActivityFactor, GoalAdjustmentPercent = dto.GoalAdjustmentPercent,
            ProteinFactorGPerKg = dto.ProteinFactorGPerKg, FatFactorGPerKg = dto.FatFactorGPerKg,
            TdeeKcal = decimal.Round(values.TdeeKcal, 2, MidpointRounding.AwayFromZero),
            TargetCalories = NutritionCalculator.RoundTarget(values.TargetCalories),
            ProteinGrams = NutritionCalculator.RoundTarget(values.ProteinGrams),
            FatGrams = NutritionCalculator.RoundTarget(values.FatGrams),
            CarbohydrateGrams = NutritionCalculator.RoundTarget(values.CarbohydrateGrams),
            CalculatedAtUtc = now
        };
        _db.NutritionCalculations.Add(calculation);
        await _db.SaveChangesAsync();
        return ToDto(calculation, warning);
    }

    public async Task<IReadOnlyList<CalculationResultDto>> GetCalculationsAsync(int traineeId, int actorId, string role)
    {
        await EnsureReadAsync(traineeId, actorId, role);
        return await _db.NutritionCalculations.AsNoTracking().Where(x => x.TraineeId == traineeId)
            .OrderByDescending(x => x.CalculatedAtUtc).Select(x => ToDto(x, null)).ToListAsync();
    }

    public async Task<CalculationResultDto> ConfirmCalculationAsync(int calculationId, int actorId, string role)
    {
        if (!await HasRoleAsync(actorId, "Coach")) throw new ForbiddenException("Only a coach can confirm a calculation.");
        var c = await _db.NutritionCalculations.FirstOrDefaultAsync(x => x.Id == calculationId)
            ?? throw new KeyNotFoundException("Nutrition calculation not found.");
        await EnsureCoachAsync(c.TraineeId, actorId);
        var confirmedAt = DateTime.UtcNow;
        var updated = await _db.NutritionCalculations.Where(x => x.Id == calculationId && !x.IsConfirmed)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(x => x.IsConfirmed, true)
                .SetProperty(x => x.ConfirmedByCoachId, actorId)
                .SetProperty(x => x.ConfirmedAtUtc, confirmedAt));
        if (updated != 1) throw new InvalidOperationException("This calculation has already been confirmed and cannot be confirmed again.");
        c.IsConfirmed = true;
        c.ConfirmedByCoachId = actorId;
        c.ConfirmedAtUtc = confirmedAt;
        return ToDto(c, null);
    }

    public async Task<IReadOnlyList<NutritionPlanResponseDto>> GetPlansAsync(int traineeId, int actorId, string role)
    {
        await EnsureReadAsync(traineeId, actorId, role);
        var today = await GetTraineeLocalDateAsync(traineeId);
        var plans = await _db.NutritionPlans.AsNoTracking().Where(x => x.TraineeId == traineeId)
            .OrderByDescending(x => x.StartDate).ToListAsync();
        return plans.Select(x => ToDto(x, today)).ToList();
    }

    public async Task<NutritionPlanResponseDto> GetPlanAsync(int planId, int actorId, string role)
    {
        var plan = await _db.NutritionPlans.AsNoTracking().FirstOrDefaultAsync(x => x.Id == planId)
            ?? throw new KeyNotFoundException("Nutrition plan not found.");
        await EnsureReadAsync(plan.TraineeId, actorId, role);
        return ToDto(plan, await GetTraineeLocalDateAsync(plan.TraineeId));
    }

    public async Task<NutritionPlanResponseDto> CreatePlanAsync(int traineeId, int actorId, string role, CreateNutritionPlanDto dto)
    {
        await EnsureCoachAsync(traineeId, actorId);
        var today = await GetTraineeLocalDateAsync(traineeId);
        if (dto.StartDate < today) throw new ArgumentException("Nutrition plan start date cannot be in the past.");
        if (dto.EndDate.HasValue && dto.EndDate < dto.StartDate) throw new ArgumentException("End date cannot precede start date.");
        decimal calories, protein, fat, carbs;
        if (dto.NutritionCalculationId.HasValue)
        {
            var calculation = await _db.NutritionCalculations.AsNoTracking().FirstOrDefaultAsync(x => x.Id == dto.NutritionCalculationId && x.TraineeId == traineeId)
                ?? throw new KeyNotFoundException("Confirmed calculation not found for this trainee.");
            if (!calculation.IsConfirmed) throw new InvalidOperationException("Confirm the nutrition calculation before using it in a plan.");
            calories = calculation.TargetCalories; protein = calculation.ProteinGrams; fat = calculation.FatGrams; carbs = calculation.CarbohydrateGrams;
            if (dto.TargetCalories.HasValue || dto.ProteinGrams.HasValue || dto.FatGrams.HasValue || dto.CarbohydrateGrams.HasValue)
                throw new ArgumentException("Calculation-based plans take an immutable snapshot of the calculation targets; omit manual target fields.");
        }
        else
        {
            if (dto.TargetCalories is null || dto.ProteinGrams is null || dto.FatGrams is null || dto.CarbohydrateGrams is null)
                throw new ArgumentException("Manual plans require calories and all three macro targets.");
            calories = dto.TargetCalories.Value; protein = dto.ProteinGrams.Value; fat = dto.FatGrams.Value; carbs = dto.CarbohydrateGrams.Value;
        }
        if (calories <= 0 || protein < 0 || fat < 0 || carbs < 0) throw new ArgumentException("Plan targets must be valid nonnegative values and calories must be positive.");
        await using var transaction = await _db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
        NutritionPlan? old = null;
        if (dto.ReplacesNutritionPlanId.HasValue)
        {
            old = await _db.NutritionPlans.FirstOrDefaultAsync(x => x.Id == dto.ReplacesNutritionPlanId && x.TraineeId == traineeId)
                ?? throw new KeyNotFoundException("Replacement plan not found for this trainee.");
            if (old.Status != NutritionPlanStatus.Active || old.StartDate > today || old.EndDate.HasValue && old.EndDate < today)
                throw new InvalidOperationException("Only a currently valid active plan can be replaced.");
            if (dto.StartDate == old.StartDate)
            {
                old.Status = NutritionPlanStatus.Cancelled;
            }
            else
            {
                if (dto.StartDate <= old.StartDate) throw new ArgumentException("Replacement must start on or after the active plan's start date.");
                old.EndDate = dto.StartDate.AddDays(-1);
                if (dto.StartDate == today) old.Status = NutritionPlanStatus.Completed;
            }
        }
        else if (await _db.NutritionPlans.AnyAsync(x => x.TraineeId == traineeId && x.Status == NutritionPlanStatus.Active
            && x.StartDate <= today && (!x.EndDate.HasValue || x.EndDate >= today)))
        {
            throw new InvalidOperationException("A currently valid nutrition plan already exists; provide ReplacesNutritionPlanId.");
        }
        else if (dto.StartDate == today)
        {
            var expired = await _db.NutritionPlans.Where(x => x.TraineeId == traineeId && x.Status == NutritionPlanStatus.Active
                && (x.StartDate > today || x.EndDate.HasValue && x.EndDate < today)).ToListAsync();
            foreach (var expiredPlan in expired) expiredPlan.Status = NutritionPlanStatus.Completed;
        }
        var plan = new NutritionPlan
        {
            TraineeId = traineeId, CoachId = actorId, NutritionCalculationId = dto.NutritionCalculationId,
            ReplacesNutritionPlanId = old?.Id, StartDate = dto.StartDate, EndDate = dto.EndDate,
            Status = dto.StartDate == today ? NutritionPlanStatus.Active : NutritionPlanStatus.Scheduled,
            TargetCalories = calories, ProteinGrams = protein, FatGrams = fat, CarbohydrateGrams = carbs,
            CreatedAtUtc = DateTime.UtcNow, UpdatedAtUtc = DateTime.UtcNow
        };
        _db.NutritionPlans.Add(plan);
        await _db.SaveChangesAsync();
        await transaction.CommitAsync();
        return ToDto(plan, today);
    }

    public async Task<NutritionPlanResponseDto> UpdatePlanAsync(int planId, int actorId, string role, UpdateNutritionPlanDto dto)
    {
        var plan = await _db.NutritionPlans.FirstOrDefaultAsync(x => x.Id == planId)
            ?? throw new KeyNotFoundException("Nutrition plan not found.");
        await EnsureCoachAsync(plan.TraineeId, actorId);
        if (plan.Status is not (NutritionPlanStatus.Draft or NutritionPlanStatus.Scheduled))
            throw new InvalidOperationException("Only draft or scheduled nutrition plans can be edited; active plan targets are immutable.");
        var today = await GetTraineeLocalDateAsync(plan.TraineeId);
        if (dto.StartDate.HasValue)
        {
            if (plan.ReplacesNutritionPlanId.HasValue) throw new InvalidOperationException("A replacement plan's start date cannot change because it defines the previous plan's end date.");
            if (dto.StartDate.Value < today) throw new ArgumentException("Nutrition plan start date cannot be in the past.");
            plan.StartDate = dto.StartDate.Value;
        }
        if (dto.EndDate.HasValue) plan.EndDate = dto.EndDate.Value;
        if (plan.EndDate.HasValue && plan.EndDate < plan.StartDate) throw new ArgumentException("End date cannot precede start date.");
        var hasTarget = dto.TargetCalories.HasValue || dto.ProteinGrams.HasValue || dto.FatGrams.HasValue || dto.CarbohydrateGrams.HasValue;
        if (hasTarget)
        {
            if (plan.NutritionCalculationId.HasValue) throw new InvalidOperationException("Calculation-based target snapshots cannot be edited.");
            if (!dto.TargetCalories.HasValue || !dto.ProteinGrams.HasValue || !dto.FatGrams.HasValue || !dto.CarbohydrateGrams.HasValue)
                throw new ArgumentException("Updating manual targets requires calories and all three macro targets.");
            if (dto.TargetCalories <= 0 || dto.ProteinGrams < 0 || dto.FatGrams < 0 || dto.CarbohydrateGrams < 0)
                throw new ArgumentException("Plan targets must be valid nonnegative values and calories must be positive.");
            plan.TargetCalories = dto.TargetCalories.Value;
            plan.ProteinGrams = dto.ProteinGrams.Value;
            plan.FatGrams = dto.FatGrams.Value;
            plan.CarbohydrateGrams = dto.CarbohydrateGrams.Value;
        }
        plan.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return ToDto(plan, today);
    }

    public async Task<NutritionPlanResponseDto> SetPlanStatusAsync(int planId, int actorId, string role, string action)
    {
        var plan = await _db.NutritionPlans.FirstOrDefaultAsync(x => x.Id == planId)
            ?? throw new KeyNotFoundException("Nutrition plan not found.");
        await EnsureCoachAsync(plan.TraineeId, actorId);
        if (action == "cancel")
        {
            if (plan.Status is NutritionPlanStatus.Completed or NutritionPlanStatus.Cancelled) throw new InvalidOperationException("A completed or cancelled plan cannot be cancelled again.");
            plan.Status = NutritionPlanStatus.Cancelled;
        }
        else if (action == "activate")
        {
            var today = await GetTraineeLocalDateAsync(plan.TraineeId);
            if (plan.StartDate > today) throw new InvalidOperationException("A scheduled plan cannot activate before its start date.");
            if (plan.EndDate.HasValue && plan.EndDate < today) throw new InvalidOperationException("An expired plan cannot be activated.");
            if (plan.Status is NutritionPlanStatus.Completed or NutritionPlanStatus.Cancelled) throw new InvalidOperationException("A completed or cancelled plan cannot be activated.");
            await using var tx = await _db.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
            var others = await _db.NutritionPlans.Where(x => x.TraineeId == plan.TraineeId && x.Status == NutritionPlanStatus.Active && x.Id != plan.Id).ToListAsync();
            var conflicting = others.Where(x => x.StartDate <= today && (!x.EndDate.HasValue || x.EndDate >= today)).ToList();
            if (conflicting.Count > 0) throw new InvalidOperationException("Cancel or replace the current valid plan before activating this one.");
            foreach (var expired in others) expired.Status = NutritionPlanStatus.Completed;
            plan.Status = NutritionPlanStatus.Active;
            plan.UpdatedAtUtc = DateTime.UtcNow;
            await _db.SaveChangesAsync();
            await tx.CommitAsync();
            return ToDto(plan, today);
        }
        else throw new ArgumentException("Action must be activate or cancel.");
        plan.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return ToDto(plan, await GetTraineeLocalDateAsync(plan.TraineeId));
    }

    public async Task<IReadOnlyList<MealResponseDto>> GetMealsAsync(int planId, int actorId, string role)
    {
        var plan = await _db.NutritionPlans.AsNoTracking().FirstOrDefaultAsync(x => x.Id == planId)
            ?? throw new KeyNotFoundException("Nutrition plan not found.");
        await EnsureReadAsync(plan.TraineeId, actorId, role);
        return await _db.Meals.AsNoTracking().Include(x => x.Foods).Where(x => x.NutritionPlanId == planId).OrderBy(x => x.SortOrder)
            .Select(x => ToDto(x)).ToListAsync();
    }

    public async Task<MealResponseDto> SaveMealAsync(int planId, int? mealId, int actorId, string role, CreateMealDto dto)
    {
        var plan = await _db.NutritionPlans.FirstOrDefaultAsync(x => x.Id == planId)
            ?? throw new KeyNotFoundException("Nutrition plan not found.");
        await EnsureCoachAsync(plan.TraineeId, actorId);
        var meal = mealId.HasValue
            ? await _db.Meals.FirstOrDefaultAsync(x => x.Id == mealId && x.NutritionPlanId == planId) ?? throw new KeyNotFoundException("Meal not found.")
            : new Meal { NutritionPlanId = planId };
        meal.Name = dto.Name.Trim(); meal.TimeLabel = dto.TimeLabel?.Trim(); meal.Notes = dto.Notes?.Trim(); meal.SortOrder = dto.SortOrder;
        if (!mealId.HasValue) _db.Meals.Add(meal);
        await _db.SaveChangesAsync();
        return await _db.Meals.AsNoTracking().Include(x => x.Foods).Where(x => x.Id == meal.Id).Select(x => ToDto(x)).SingleAsync();
    }

    public async Task<MealFoodResponseDto> SaveMealFoodAsync(int mealId, int? foodId, int actorId, string role, MealFoodDto dto)
    {
        var meal = await _db.Meals.Include(x => x.NutritionPlan).FirstOrDefaultAsync(x => x.Id == mealId)
            ?? throw new KeyNotFoundException("Meal not found.");
        await EnsureCoachAsync(meal.NutritionPlan.TraineeId, actorId);
        var food = foodId.HasValue ? await _db.MealFoods.FirstOrDefaultAsync(x => x.Id == foodId && x.MealId == mealId)
            ?? throw new KeyNotFoundException("Prescribed food not found.") : new MealFood { MealId = mealId };
        food.FoodName = dto.FoodName.Trim(); food.Quantity = dto.Quantity; food.Unit = dto.Unit.Trim(); food.Calories = dto.Calories;
        food.ProteinGrams = dto.ProteinGrams; food.CarbohydrateGrams = dto.CarbohydrateGrams; food.FatGrams = dto.FatGrams;
        if (!foodId.HasValue) _db.MealFoods.Add(food);
        await _db.SaveChangesAsync();
        return ToDto(food);
    }

    public async Task DeleteMealAsync(int planId, int mealId, int actorId, string role)
    {
        var meal = await _db.Meals.Include(x => x.NutritionPlan).FirstOrDefaultAsync(x => x.Id == mealId && x.NutritionPlanId == planId)
            ?? throw new KeyNotFoundException("Meal not found.");
        await EnsureCoachAsync(meal.NutritionPlan.TraineeId, actorId);
        await using var tx = await _db.Database.BeginTransactionAsync();
        var intakeReferences = await _db.FoodIntakeMeals.Where(x => x.PlannedMealId == mealId).ToListAsync();
        foreach (var intake in intakeReferences)
        {
            // Keep the historical meal-name snapshot; detach only the optional live-template reference.
            intake.PlannedMealId = null;
            intake.UpdatedAtUtc = DateTime.UtcNow;
        }
        var foods = await _db.MealFoods.Where(x => x.MealId == mealId).ToListAsync();
        _db.MealFoods.RemoveRange(foods);
        _db.Meals.Remove(meal);
        await _db.SaveChangesAsync();
        await tx.CommitAsync();
    }

    public async Task DeleteMealFoodAsync(int mealId, int foodId, int actorId, string role)
    {
        var meal = await _db.Meals.Include(x => x.NutritionPlan).FirstOrDefaultAsync(x => x.Id == mealId)
            ?? throw new KeyNotFoundException("Meal not found.");
        await EnsureCoachAsync(meal.NutritionPlan.TraineeId, actorId);
        var food = await _db.MealFoods.FirstOrDefaultAsync(x => x.Id == foodId && x.MealId == mealId)
            ?? throw new KeyNotFoundException("Prescribed food not found.");
        _db.MealFoods.Remove(food);
        await _db.SaveChangesAsync();
    }

    public async Task<IReadOnlyList<FoodIntakeMealResponseDto>> GetIntakeAsync(int traineeId, int actorId, string role)
    {
        await EnsureReadAsync(traineeId, actorId, role);
        return await _db.FoodIntakeMeals.AsNoTracking().Include(x => x.Foods).Where(x => x.TraineeId == traineeId).OrderByDescending(x => x.ConsumedAtUtc)
            .Select(x => ToDto(x)).ToListAsync();
    }

    public async Task<FoodIntakeMealResponseDto> SaveIntakeMealAsync(int traineeId, int? intakeId, int actorId, string role, FoodIntakeMealDto dto)
    {
        if (await HasRoleAsync(actorId, "Admin") || actorId != traineeId || !await HasRoleAsync(actorId, "Trainee")) throw new ForbiddenException("Only the trainee can create or edit food intake.");
        if (dto.ConsumedAtUtc == default) throw new ArgumentException("ConsumedAtUtc is required.");
        var intake = intakeId.HasValue ? await _db.FoodIntakeMeals.FirstOrDefaultAsync(x => x.Id == intakeId && x.TraineeId == traineeId)
            ?? throw new KeyNotFoundException("Food intake meal not found.") : new FoodIntakeMeal { TraineeId = traineeId, CreatedAtUtc = DateTime.UtcNow };
        var mealName = dto.MealNameSnapshot.Trim();
        if (dto.PlannedMealId.HasValue)
        {
            var planned = await _db.Meals.Include(x => x.NutritionPlan).FirstOrDefaultAsync(x => x.Id == dto.PlannedMealId && x.NutritionPlan.TraineeId == traineeId)
                ?? throw new KeyNotFoundException("Planned meal not found for this trainee.");
            mealName = planned.Name;
        }
        intake.PlannedMealId = dto.PlannedMealId; intake.MealNameSnapshot = mealName;
        if (dto.ConsumedAtUtc.Kind != DateTimeKind.Utc) throw new ArgumentException("ConsumedAtUtc must include a UTC designator (Z).");
        intake.ConsumedAtUtc = dto.ConsumedAtUtc;
        intake.Notes = dto.Notes?.Trim(); intake.UpdatedAtUtc = DateTime.UtcNow;
        if (!intakeId.HasValue) _db.FoodIntakeMeals.Add(intake);
        await _db.SaveChangesAsync();
        return await _db.FoodIntakeMeals.AsNoTracking().Where(x => x.Id == intake.Id).Select(x => ToDto(x)).SingleAsync();
    }

    public async Task<FoodIntakeLogResponseDto> SaveIntakeLogAsync(int intakeId, int? logId, int actorId, string role, FoodIntakeLogDto dto)
    {
        var intake = await _db.FoodIntakeMeals.FirstOrDefaultAsync(x => x.Id == intakeId && x.TraineeId == actorId)
            ?? throw new KeyNotFoundException("Food intake meal not found.");
        if (await HasRoleAsync(actorId, "Admin") || !await HasRoleAsync(actorId, "Trainee")) throw new ForbiddenException("Only the trainee can edit food intake.");
        var log = logId.HasValue ? await _db.FoodIntakeLogs.FirstOrDefaultAsync(x => x.Id == logId && x.FoodIntakeMealId == intakeId)
            ?? throw new KeyNotFoundException("Food intake log not found.") : new FoodIntakeLog { FoodIntakeMealId = intakeId };
        log.FoodNameSnapshot = dto.FoodNameSnapshot.Trim(); log.Quantity = dto.Quantity; log.Unit = dto.Unit.Trim(); log.Calories = dto.Calories;
        log.ProteinGrams = dto.ProteinGrams; log.CarbohydrateGrams = dto.CarbohydrateGrams; log.FatGrams = dto.FatGrams;
        if (!logId.HasValue) _db.FoodIntakeLogs.Add(log);
        intake.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        return ToDto(log);
    }

    public async Task DeleteIntakeLogAsync(int logId, int actorId, string role)
    {
        var log = await _db.FoodIntakeLogs.Include(x => x.FoodIntakeMeal).FirstOrDefaultAsync(x => x.Id == logId && x.FoodIntakeMeal.TraineeId == actorId)
            ?? throw new KeyNotFoundException("Food intake log not found.");
        if (await HasRoleAsync(actorId, "Admin") || !await HasRoleAsync(actorId, "Trainee")) throw new ForbiddenException("Only the trainee can remove food intake.");
        _db.FoodIntakeLogs.Remove(log);
        log.FoodIntakeMeal.UpdatedAtUtc = DateTime.UtcNow;
        await _db.SaveChangesAsync();
    }

    public async Task DeleteIntakeMealAsync(int intakeId, int actorId, string role)
    {
        var intake = await _db.FoodIntakeMeals.Include(x => x.Foods).FirstOrDefaultAsync(x => x.Id == intakeId && x.TraineeId == actorId)
            ?? throw new KeyNotFoundException("Food intake meal not found.");
        if (await HasRoleAsync(actorId, "Admin") || !await HasRoleAsync(actorId, "Trainee"))
            throw new ForbiddenException("Only the trainee can remove food intake.");
        _db.FoodIntakeLogs.RemoveRange(intake.Foods);
        _db.FoodIntakeMeals.Remove(intake);
        await _db.SaveChangesAsync();
    }

    private static TraineeProfileResponseDto ToDto(TraineeProfile p) => new(p.Id, p.TraineeId, p.DateOfBirth, p.HeightCm, p.SexCategory, p.TimeZoneId, p.CreatedAtUtc, p.UpdatedAtUtc);
    private static CoachProfileResponseDto ToDto(CoachProfile p) => new(p.Id, p.CoachId, p.ProfessionalTitle, p.Bio, p.Qualifications, p.Specialties, p.CreatedAtUtc, p.UpdatedAtUtc);
    private static InBodyAssessmentResponseDto ToDto(InBodyAssessment x) => new(x.Id, x.TraineeId, x.RecordedByCoachId, x.WeightKg, x.BodyFatPercentage, x.FatMassKg, x.SkeletalMuscleMassKg, x.Bmi, x.VisceralFatScore, x.TotalBodyWaterKg, x.DeviceReportedBmrKcal, x.MeasuredAtUtc, x.CreatedAtUtc, x.UpdatedAtUtc);
    private static CalculationResultDto ToDto(NutritionCalculation x, string? warning) => new(x.Id, x.TraineeId, x.InBodyAssessmentId, x.InBodyAssessmentMeasuredAtUtc, x.StaleAssessmentOverride, x.WeightKg, x.DeviceReportedBmrKcal, x.ActivityFactor, x.GoalAdjustmentPercent, x.ProteinFactorGPerKg, x.FatFactorGPerKg, x.TdeeKcal, x.TargetCalories, x.ProteinGrams, x.FatGrams, x.CarbohydrateGrams, x.MethodVersion, x.CalculatedAtUtc, x.IsConfirmed, warning);
    private static NutritionPlanResponseDto ToDto(NutritionPlan x, DateOnly today)
    {
        return new(x.Id, x.TraineeId, x.CoachId, x.NutritionCalculationId, x.ReplacesNutritionPlanId, x.StartDate, x.EndDate,
            x.Status.ToString(), x.TargetCalories, x.ProteinGrams, x.FatGrams, x.CarbohydrateGrams,
            NutritionTimeZonePolicy.IsCurrentlyValid(x.Status.ToString(), x.StartDate, x.EndDate, today),
            x.CreatedAtUtc, x.UpdatedAtUtc);
    }
    private async Task<DateOnly> GetTraineeLocalDateAsync(int traineeId)
    {
        var zoneId = await _db.TraineeProfiles.AsNoTracking().Where(p => p.TraineeId == traineeId)
            .Select(p => p.TimeZoneId).FirstOrDefaultAsync() ?? NutritionTimeZonePolicy.DefaultTimeZoneId;
        return NutritionTimeZonePolicy.LocalDate(DateTime.UtcNow, zoneId);
    }
    private static MealResponseDto ToDto(Meal x) => new(x.Id, x.NutritionPlanId, x.Name, x.TimeLabel, x.Notes, x.SortOrder, x.Foods.OrderBy(f => f.Id).Select(ToDto).ToList());
    private static MealFoodResponseDto ToDto(MealFood x) => new(x.Id, x.FoodName, x.Quantity, x.Unit, x.Calories, x.ProteinGrams, x.CarbohydrateGrams, x.FatGrams);
    private static FoodIntakeMealResponseDto ToDto(FoodIntakeMeal x) => new(x.Id, x.TraineeId, x.PlannedMealId, x.MealNameSnapshot, x.ConsumedAtUtc, x.Notes, x.Foods.OrderBy(f => f.Id).Select(ToDto).ToList());
    private static FoodIntakeLogResponseDto ToDto(FoodIntakeLog x) => new(x.Id, x.FoodIntakeMealId, x.FoodNameSnapshot, x.Quantity, x.Unit, x.Calories, x.ProteinGrams, x.CarbohydrateGrams, x.FatGrams);
}
