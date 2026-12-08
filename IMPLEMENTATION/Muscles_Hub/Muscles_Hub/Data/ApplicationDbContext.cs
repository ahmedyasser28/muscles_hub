using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Models;

namespace Muscles_Hub.Data;

public class ApplicationDbContext : IdentityDbContext<ApplicationUser, IdentityRole<int>, int>
{
    public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<CoachingPlan> CoachingPlans => Set<CoachingPlan>();
    public DbSet<Exercise> Exercises => Set<Exercise>();
    public DbSet<PlanDay> PlanDays => Set<PlanDay>();
    public DbSet<PlanExercise> PlanExercises => Set<PlanExercise>();
    public DbSet<PlanExerciseSet> PlanExerciseSets => Set<PlanExerciseSet>();
    public DbSet<WorkoutSession> WorkoutSessions => Set<WorkoutSession>();
    public DbSet<ExercisePerformance> ExercisePerformances => Set<ExercisePerformance>();
    public DbSet<TraineeProfile> TraineeProfiles => Set<TraineeProfile>();
    public DbSet<CoachProfile> CoachProfiles => Set<CoachProfile>();
    public DbSet<InBodyAssessment> InBodyAssessments => Set<InBodyAssessment>();
    public DbSet<NutritionCalculation> NutritionCalculations => Set<NutritionCalculation>();
    public DbSet<NutritionPlan> NutritionPlans => Set<NutritionPlan>();
    public DbSet<Meal> Meals => Set<Meal>();
    public DbSet<MealFood> MealFoods => Set<MealFood>();
    public DbSet<FoodIntakeMeal> FoodIntakeMeals => Set<FoodIntakeMeal>();
    public DbSet<FoodIntakeLog> FoodIntakeLogs => Set<FoodIntakeLog>();
    public DbSet<CoachTraineeRelationship> CoachTraineeRelationships => Set<CoachTraineeRelationship>();
    public DbSet<CoachAssignmentRequest> CoachAssignmentRequests => Set<CoachAssignmentRequest>();
    public DbSet<TraineeComplaint> TraineeComplaints => Set<TraineeComplaint>();
    public DbSet<TraineeComplaintAuditEntry> TraineeComplaintAuditEntries => Set<TraineeComplaintAuditEntry>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);
    }
}
