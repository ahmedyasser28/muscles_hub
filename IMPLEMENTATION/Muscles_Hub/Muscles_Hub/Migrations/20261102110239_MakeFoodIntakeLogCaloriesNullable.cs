using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Muscles_Hub.Migrations
{
    /// <inheritdoc />
    public partial class MakeFoodIntakeLogCaloriesNullable : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_FoodIntakeLogs_NutritionValues",
                table: "FoodIntakeLogs");

            migrationBuilder.AlterColumn<decimal>(
                name: "Calories",
                table: "FoodIntakeLogs",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: true,
                oldClrType: typeof(decimal),
                oldType: "decimal(9,2)",
                oldPrecision: 9,
                oldScale: 2);

            migrationBuilder.AddCheckConstraint(
                name: "CK_FoodIntakeLogs_NutritionValues",
                table: "FoodIntakeLogs",
                sql: "[Quantity] > 0 AND ([Calories] IS NULL OR [Calories] >= 0) AND [ProteinGrams] >= 0 AND [CarbohydrateGrams] >= 0 AND [FatGrams] >= 0");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_FoodIntakeLogs_NutritionValues",
                table: "FoodIntakeLogs");

            migrationBuilder.AlterColumn<decimal>(
                name: "Calories",
                table: "FoodIntakeLogs",
                type: "decimal(9,2)",
                precision: 9,
                scale: 2,
                nullable: false,
                defaultValue: 0m,
                oldClrType: typeof(decimal),
                oldType: "decimal(9,2)",
                oldPrecision: 9,
                oldScale: 2,
                oldNullable: true);

            migrationBuilder.AddCheckConstraint(
                name: "CK_FoodIntakeLogs_NutritionValues",
                table: "FoodIntakeLogs",
                sql: "[Quantity] > 0 AND [Calories] >= 0 AND [ProteinGrams] >= 0 AND [CarbohydrateGrams] >= 0 AND [FatGrams] >= 0");
        }
    }
}
