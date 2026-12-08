using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Muscles_Hub.Migrations
{
    /// <inheritdoc />
    public partial class AddNutritionModule : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CoachProfiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CoachId = table.Column<int>(type: "int", nullable: false),
                    ProfessionalTitle = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: true),
                    Bio = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Qualifications = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    Specialties = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CoachProfiles", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CoachProfiles_AspNetUsers_CoachId",
                        column: x => x.CoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "InBodyAssessments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    RecordedByCoachId = table.Column<int>(type: "int", nullable: true),
                    WeightKg = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: false),
                    BodyFatPercentage = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: true),
                    FatMassKg = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: true),
                    SkeletalMuscleMassKg = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: true),
                    Bmi = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: true),
                    VisceralFatScore = table.Column<decimal>(type: "decimal(6,2)", precision: 6, scale: 2, nullable: true),
                    TotalBodyWaterKg = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: true),
                    DeviceReportedBmrKcal = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: true),
                    MeasuredAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InBodyAssessments", x => x.Id);
                    table.UniqueConstraint("AK_InBodyAssessments_Id_TraineeId", x => new { x.Id, x.TraineeId });
                    table.CheckConstraint("CK_InBodyAssessments_WeightKg", "[WeightKg] > 0");
                    table.ForeignKey(
                        name: "FK_InBodyAssessments_AspNetUsers_RecordedByCoachId",
                        column: x => x.RecordedByCoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_InBodyAssessments_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TraineeProfiles",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    DateOfBirth = table.Column<DateOnly>(type: "date", nullable: false),
                    HeightCm = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    SexCategory = table.Column<string>(type: "nvarchar(30)", maxLength: 30, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TraineeProfiles", x => x.Id);
                    table.CheckConstraint("CK_TraineeProfiles_HeightCm", "[HeightCm] > 0");
                    table.ForeignKey(
                        name: "FK_TraineeProfiles_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "NutritionCalculations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    CoachId = table.Column<int>(type: "int", nullable: true),
                    InBodyAssessmentId = table.Column<int>(type: "int", nullable: false),
                    WeightKg = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: false),
                    DeviceReportedBmrKcal = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    ActivityFactor = table.Column<decimal>(type: "decimal(4,3)", precision: 4, scale: 3, nullable: false),
                    GoalAdjustmentPercent = table.Column<decimal>(type: "decimal(6,2)", precision: 6, scale: 2, nullable: false),
                    ProteinFactorGPerKg = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    FatFactorGPerKg = table.Column<decimal>(type: "decimal(5,2)", precision: 5, scale: 2, nullable: false),
                    TdeeKcal = table.Column<decimal>(type: "decimal(9,2)", precision: 9, scale: 2, nullable: false),
                    TargetCalories = table.Column<decimal>(type: "decimal(9,2)", precision: 9, scale: 2, nullable: false),
                    ProteinGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    FatGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    CarbohydrateGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    MethodVersion = table.Column<string>(type: "nvarchar(80)", maxLength: 80, nullable: false),
                    CalculatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    IsConfirmed = table.Column<bool>(type: "bit", nullable: false),
                    ConfirmedByCoachId = table.Column<int>(type: "int", nullable: true),
                    ConfirmedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NutritionCalculations", x => x.Id);
                    table.UniqueConstraint("AK_NutritionCalculations_Id_TraineeId", x => new { x.Id, x.TraineeId });
                    table.CheckConstraint("CK_NutritionCalculations_Confirmation", "([IsConfirmed] = 0 AND [ConfirmedByCoachId] IS NULL AND [ConfirmedAtUtc] IS NULL) OR ([IsConfirmed] = 1 AND [ConfirmedByCoachId] IS NOT NULL AND [ConfirmedAtUtc] IS NOT NULL)");
                    table.CheckConstraint("CK_NutritionCalculations_PositiveOutputs", "[WeightKg] > 0 AND [DeviceReportedBmrKcal] > 0 AND [TdeeKcal] > 0 AND [TargetCalories] > 0 AND [ProteinGrams] >= 0 AND [FatGrams] >= 0 AND [CarbohydrateGrams] >= 0");
                    table.ForeignKey(
                        name: "FK_NutritionCalculations_AspNetUsers_CoachId",
                        column: x => x.CoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NutritionCalculations_AspNetUsers_ConfirmedByCoachId",
                        column: x => x.ConfirmedByCoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NutritionCalculations_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NutritionCalculations_InBodyAssessments_InBodyAssessmentId_TraineeId",
                        columns: x => new { x.InBodyAssessmentId, x.TraineeId },
                        principalTable: "InBodyAssessments",
                        principalColumns: new[] { "Id", "TraineeId" },
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "NutritionPlans",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    CoachId = table.Column<int>(type: "int", nullable: true),
                    NutritionCalculationId = table.Column<int>(type: "int", nullable: true),
                    ReplacesNutritionPlanId = table.Column<int>(type: "int", nullable: true),
                    StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                    EndDate = table.Column<DateOnly>(type: "date", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(20)", maxLength: 20, nullable: false),
                    TargetCalories = table.Column<decimal>(type: "decimal(9,2)", precision: 9, scale: 2, nullable: false),
                    ProteinGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    FatGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    CarbohydrateGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_NutritionPlans", x => x.Id);
                    table.UniqueConstraint("AK_NutritionPlans_Id_TraineeId", x => new { x.Id, x.TraineeId });
                    table.CheckConstraint("CK_NutritionPlans_DateRange", "[EndDate] IS NULL OR [EndDate] >= [StartDate]");
                    table.CheckConstraint("CK_NutritionPlans_Targets", "[TargetCalories] > 0 AND [ProteinGrams] >= 0 AND [FatGrams] >= 0 AND [CarbohydrateGrams] >= 0");
                    table.ForeignKey(
                        name: "FK_NutritionPlans_AspNetUsers_CoachId",
                        column: x => x.CoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NutritionPlans_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NutritionPlans_NutritionCalculations_NutritionCalculationId_TraineeId",
                        columns: x => new { x.NutritionCalculationId, x.TraineeId },
                        principalTable: "NutritionCalculations",
                        principalColumns: new[] { "Id", "TraineeId" },
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_NutritionPlans_NutritionPlans_ReplacesNutritionPlanId",
                        column: x => x.ReplacesNutritionPlanId,
                        principalTable: "NutritionPlans",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Meals",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    NutritionPlanId = table.Column<int>(type: "int", nullable: false),
                    Name = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    TimeLabel = table.Column<string>(type: "nvarchar(60)", maxLength: 60, nullable: true),
                    Notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    SortOrder = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Meals", x => x.Id);
                    table.CheckConstraint("CK_Meals_SortOrder", "[SortOrder] >= 0");
                    table.ForeignKey(
                        name: "FK_Meals_NutritionPlans_NutritionPlanId",
                        column: x => x.NutritionPlanId,
                        principalTable: "NutritionPlans",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "FoodIntakeMeals",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    PlannedMealId = table.Column<int>(type: "int", nullable: true),
                    MealNameSnapshot = table.Column<string>(type: "nvarchar(120)", maxLength: 120, nullable: false),
                    ConsumedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FoodIntakeMeals", x => x.Id);
                    table.ForeignKey(
                        name: "FK_FoodIntakeMeals_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_FoodIntakeMeals_Meals_PlannedMealId",
                        column: x => x.PlannedMealId,
                        principalTable: "Meals",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "MealFoods",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MealId = table.Column<int>(type: "int", nullable: false),
                    FoodName = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Quantity = table.Column<decimal>(type: "decimal(9,3)", precision: 9, scale: 3, nullable: false),
                    Unit = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Calories = table.Column<decimal>(type: "decimal(9,2)", precision: 9, scale: 2, nullable: false),
                    ProteinGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    CarbohydrateGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    FatGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_MealFoods", x => x.Id);
                    table.CheckConstraint("CK_MealFoods_NutritionValues", "[Quantity] > 0 AND [Calories] >= 0 AND [ProteinGrams] >= 0 AND [CarbohydrateGrams] >= 0 AND [FatGrams] >= 0");
                    table.ForeignKey(
                        name: "FK_MealFoods_Meals_MealId",
                        column: x => x.MealId,
                        principalTable: "Meals",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "FoodIntakeLogs",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FoodIntakeMealId = table.Column<int>(type: "int", nullable: false),
                    FoodNameSnapshot = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Quantity = table.Column<decimal>(type: "decimal(9,3)", precision: 9, scale: 3, nullable: false),
                    Unit = table.Column<string>(type: "nvarchar(40)", maxLength: 40, nullable: false),
                    Calories = table.Column<decimal>(type: "decimal(9,2)", precision: 9, scale: 2, nullable: false),
                    ProteinGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    CarbohydrateGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false),
                    FatGrams = table.Column<decimal>(type: "decimal(8,2)", precision: 8, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FoodIntakeLogs", x => x.Id);
                    table.CheckConstraint("CK_FoodIntakeLogs_NutritionValues", "[Quantity] > 0 AND [Calories] >= 0 AND [ProteinGrams] >= 0 AND [CarbohydrateGrams] >= 0 AND [FatGrams] >= 0");
                    table.ForeignKey(
                        name: "FK_FoodIntakeLogs_FoodIntakeMeals_FoodIntakeMealId",
                        column: x => x.FoodIntakeMealId,
                        principalTable: "FoodIntakeMeals",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CoachProfiles_CoachId",
                table: "CoachProfiles",
                column: "CoachId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FoodIntakeLogs_FoodIntakeMealId",
                table: "FoodIntakeLogs",
                column: "FoodIntakeMealId");

            migrationBuilder.CreateIndex(
                name: "IX_FoodIntakeMeals_PlannedMealId",
                table: "FoodIntakeMeals",
                column: "PlannedMealId");

            migrationBuilder.CreateIndex(
                name: "IX_FoodIntakeMeals_TraineeId_ConsumedAtUtc",
                table: "FoodIntakeMeals",
                columns: new[] { "TraineeId", "ConsumedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_InBodyAssessments_RecordedByCoachId",
                table: "InBodyAssessments",
                column: "RecordedByCoachId");

            migrationBuilder.CreateIndex(
                name: "IX_InBodyAssessments_TraineeId_MeasuredAtUtc",
                table: "InBodyAssessments",
                columns: new[] { "TraineeId", "MeasuredAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_MealFoods_MealId",
                table: "MealFoods",
                column: "MealId");

            migrationBuilder.CreateIndex(
                name: "IX_Meals_NutritionPlanId_SortOrder",
                table: "Meals",
                columns: new[] { "NutritionPlanId", "SortOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_NutritionCalculations_CoachId",
                table: "NutritionCalculations",
                column: "CoachId");

            migrationBuilder.CreateIndex(
                name: "IX_NutritionCalculations_ConfirmedByCoachId",
                table: "NutritionCalculations",
                column: "ConfirmedByCoachId");

            migrationBuilder.CreateIndex(
                name: "IX_NutritionCalculations_InBodyAssessmentId_TraineeId",
                table: "NutritionCalculations",
                columns: new[] { "InBodyAssessmentId", "TraineeId" });

            migrationBuilder.CreateIndex(
                name: "IX_NutritionCalculations_TraineeId_CalculatedAtUtc",
                table: "NutritionCalculations",
                columns: new[] { "TraineeId", "CalculatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_NutritionPlans_CoachId",
                table: "NutritionPlans",
                column: "CoachId");

            migrationBuilder.CreateIndex(
                name: "IX_NutritionPlans_NutritionCalculationId_TraineeId",
                table: "NutritionPlans",
                columns: new[] { "NutritionCalculationId", "TraineeId" });

            migrationBuilder.CreateIndex(
                name: "IX_NutritionPlans_ReplacesNutritionPlanId",
                table: "NutritionPlans",
                column: "ReplacesNutritionPlanId");

            migrationBuilder.CreateIndex(
                name: "IX_NutritionPlans_TraineeId_Status",
                table: "NutritionPlans",
                columns: new[] { "TraineeId", "Status" },
                unique: true,
                filter: "[Status] = N'Active'");

            migrationBuilder.CreateIndex(
                name: "IX_TraineeProfiles_TraineeId",
                table: "TraineeProfiles",
                column: "TraineeId",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CoachProfiles");

            migrationBuilder.DropTable(
                name: "FoodIntakeLogs");

            migrationBuilder.DropTable(
                name: "MealFoods");

            migrationBuilder.DropTable(
                name: "TraineeProfiles");

            migrationBuilder.DropTable(
                name: "FoodIntakeMeals");

            migrationBuilder.DropTable(
                name: "Meals");

            migrationBuilder.DropTable(
                name: "NutritionPlans");

            migrationBuilder.DropTable(
                name: "NutritionCalculations");

            migrationBuilder.DropTable(
                name: "InBodyAssessments");
        }
    }
}
