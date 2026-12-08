using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Muscles_Hub.Migrations
{
    /// <inheritdoc />
    public partial class PreserveNutritionCalculationInputSnapshot : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "InBodyAssessmentId",
                table: "NutritionCalculations",
                type: "int",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "int");

            migrationBuilder.AddColumn<DateTime>(
                name: "InBodyAssessmentMeasuredAtUtc",
                table: "NutritionCalculations",
                type: "datetime2",
                nullable: true);

            migrationBuilder.AddColumn<bool>(
                name: "StaleAssessmentOverride",
                table: "NutritionCalculations",
                type: "bit",
                nullable: false,
                defaultValue: false);

            migrationBuilder.Sql(@"
UPDATE calculations
SET InBodyAssessmentMeasuredAtUtc = assessments.MeasuredAtUtc
FROM NutritionCalculations AS calculations
INNER JOIN InBodyAssessments AS assessments
    ON assessments.Id = calculations.InBodyAssessmentId
   AND assessments.TraineeId = calculations.TraineeId
WHERE calculations.InBodyAssessmentId IS NOT NULL;");

            migrationBuilder.AddCheckConstraint(
                name: "CK_NutritionCalculations_AssessmentSnapshot",
                table: "NutritionCalculations",
                sql: "([InBodyAssessmentId] IS NULL AND [InBodyAssessmentMeasuredAtUtc] IS NULL) OR ([InBodyAssessmentId] IS NOT NULL AND [InBodyAssessmentMeasuredAtUtc] IS NOT NULL)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_NutritionCalculations_AssessmentSnapshot",
                table: "NutritionCalculations");

            migrationBuilder.DropColumn(
                name: "InBodyAssessmentMeasuredAtUtc",
                table: "NutritionCalculations");

            migrationBuilder.DropColumn(
                name: "StaleAssessmentOverride",
                table: "NutritionCalculations");

            migrationBuilder.AlterColumn<int>(
                name: "InBodyAssessmentId",
                table: "NutritionCalculations",
                type: "int",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);
        }
    }
}
