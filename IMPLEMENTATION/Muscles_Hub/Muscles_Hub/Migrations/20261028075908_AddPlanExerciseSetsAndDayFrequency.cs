using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Muscles_Hub.Migrations
{
    /// <inheritdoc />
    public partial class AddPlanExerciseSetsAndDayFrequency : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
IF EXISTS (
    SELECT 1 FROM dbo.PlanExercises
    WHERE Sets < 1 OR TargetReps < 1 OR TargetWeightKg < 0
)
    THROW 51000, 'Cannot migrate invalid legacy plan exercise targets.', 1;

IF EXISTS (
    SELECT 1
    FROM dbo.ExercisePerformances ep
    LEFT JOIN dbo.PlanExercises pe ON pe.Id = ep.PlanExerciseId
    WHERE pe.Id IS NULL OR ep.SetNumber < 1 OR ep.SetNumber > pe.Sets
)
    THROW 51001, 'Cannot map one or more performance records to a prescribed set.', 1;");

            migrationBuilder.AddColumn<int>(
                name: "SessionsPerWeek",
                table: "PlanDays",
                type: "int",
                nullable: true);

            migrationBuilder.Sql("UPDATE dbo.PlanDays SET SessionsPerWeek = 1 WHERE SessionsPerWeek IS NULL;");

            migrationBuilder.AlterColumn<int>(
                name: "SessionsPerWeek",
                table: "PlanDays",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.CreateTable(
                name: "PlanExerciseSets",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    PlanExerciseId = table.Column<int>(type: "int", nullable: false),
                    SetNumber = table.Column<int>(type: "int", nullable: false),
                    TargetMinReps = table.Column<int>(type: "int", nullable: false),
                    TargetMaxReps = table.Column<int>(type: "int", nullable: false),
                    TargetWeightKg = table.Column<decimal>(type: "decimal(7,2)", precision: 7, scale: 2, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PlanExerciseSets", x => x.Id);
                    table.CheckConstraint("CK_PlanExerciseSets_SetNumber_Positive", "[SetNumber] > 0");
                    table.CheckConstraint("CK_PlanExerciseSets_TargetMaxReps_GteMin", "[TargetMaxReps] >= [TargetMinReps]");
                    table.CheckConstraint("CK_PlanExerciseSets_TargetMinReps_Positive", "[TargetMinReps] > 0");
                    table.CheckConstraint("CK_PlanExerciseSets_TargetWeightKg_NonNegative", "[TargetWeightKg] >= 0");
                    table.ForeignKey(
                        name: "FK_PlanExerciseSets_PlanExercises_PlanExerciseId",
                        column: x => x.PlanExerciseId,
                        principalTable: "PlanExercises",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            // Expand each legacy shared prescription into one row per existing set.
            migrationBuilder.Sql(@"
DECLARE @SetNumber int = 1;
WHILE EXISTS (SELECT 1 FROM dbo.PlanExercises WHERE Sets >= @SetNumber)
BEGIN
    INSERT INTO dbo.PlanExerciseSets (PlanExerciseId, SetNumber, TargetMinReps, TargetMaxReps, TargetWeightKg)
    SELECT pe.Id, @SetNumber, pe.TargetReps, pe.TargetReps, pe.TargetWeightKg
    FROM dbo.PlanExercises pe
    WHERE pe.Sets >= @SetNumber;

    SET @SetNumber = @SetNumber + 1;
END;");

            migrationBuilder.AddColumn<int>(
                name: "PlanExerciseSetId",
                table: "ExercisePerformances",
                type: "int",
                nullable: true);

            migrationBuilder.Sql(@"
UPDATE ep
SET PlanExerciseSetId = pes.Id
FROM dbo.ExercisePerformances ep
INNER JOIN dbo.PlanExerciseSets pes
    ON pes.PlanExerciseId = ep.PlanExerciseId
   AND pes.SetNumber = ep.SetNumber;

IF EXISTS (SELECT 1 FROM dbo.ExercisePerformances WHERE PlanExerciseSetId IS NULL)
    THROW 51002, 'At least one performance record was not mapped to a prescribed set.', 1;");

            migrationBuilder.AlterColumn<int>(
                name: "PlanExerciseSetId",
                table: "ExercisePerformances",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            migrationBuilder.DropForeignKey(
                name: "FK_ExercisePerformances_PlanExercises_PlanExerciseId",
                table: "ExercisePerformances");

            migrationBuilder.DropIndex(
                name: "IX_ExercisePerformances_PlanExerciseId",
                table: "ExercisePerformances");

            migrationBuilder.DropIndex(
                name: "IX_ExercisePerformances_WorkoutSessionId_PlanExerciseId_SetNumber",
                table: "ExercisePerformances");

            migrationBuilder.AddCheckConstraint(
                name: "CK_PlanDays_SessionsPerWeek_Positive",
                table: "PlanDays",
                sql: "[SessionsPerWeek] > 0");

            migrationBuilder.CreateIndex(
                name: "IX_ExercisePerformances_PlanExerciseSetId",
                table: "ExercisePerformances",
                column: "PlanExerciseSetId");

            migrationBuilder.CreateIndex(
                name: "IX_ExercisePerformances_WorkoutSessionId_PlanExerciseSetId",
                table: "ExercisePerformances",
                columns: new[] { "WorkoutSessionId", "PlanExerciseSetId" },
                unique: true);

            migrationBuilder.DropColumn(name: "PlanExerciseId", table: "ExercisePerformances");
            migrationBuilder.DropColumn(name: "SetNumber", table: "ExercisePerformances");
            migrationBuilder.DropColumn(name: "Sets", table: "PlanExercises");
            migrationBuilder.DropColumn(name: "TargetReps", table: "PlanExercises");
            migrationBuilder.DropColumn(name: "TargetWeightKg", table: "PlanExercises");

            migrationBuilder.CreateIndex(
                name: "IX_PlanExerciseSets_PlanExerciseId_SetNumber",
                table: "PlanExerciseSets",
                columns: new[] { "PlanExerciseId", "SetNumber" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ExercisePerformances_PlanExerciseSets_PlanExerciseSetId",
                table: "ExercisePerformances",
                column: "PlanExerciseSetId",
                principalTable: "PlanExerciseSets",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql(@"
IF EXISTS (
    SELECT pe.Id
    FROM dbo.PlanExercises pe
    LEFT JOIN dbo.PlanExerciseSets pes ON pes.PlanExerciseId = pe.Id
    GROUP BY pe.Id
    HAVING COUNT(pes.Id) = 0
        OR MIN(pes.SetNumber) <> 1
        OR MAX(pes.SetNumber) <> COUNT(pes.Id)
        OR MIN(pes.TargetMinReps) <> MAX(pes.TargetMinReps)
        OR MIN(pes.TargetMaxReps) <> MAX(pes.TargetMaxReps)
        OR MIN(pes.TargetMinReps) <> MIN(pes.TargetMaxReps)
        OR MIN(pes.TargetWeightKg) <> MAX(pes.TargetWeightKg)
)
    THROW 51003, 'Cannot downgrade: per-set prescriptions cannot be represented by the legacy shared targets.', 1;

IF EXISTS (SELECT 1 FROM dbo.PlanDays WHERE SessionsPerWeek <> 1)
    THROW 51004, 'Cannot downgrade: non-default weekly frequencies cannot be represented by the legacy schema.', 1;");

            migrationBuilder.AddColumn<int>(
                name: "Sets",
                table: "PlanExercises",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TargetReps",
                table: "PlanExercises",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<decimal>(
                name: "TargetWeightKg",
                table: "PlanExercises",
                type: "decimal(7,2)",
                precision: 7,
                scale: 2,
                nullable: true);

            migrationBuilder.Sql(@"
UPDATE pe
SET Sets = targets.SetCount,
    TargetReps = targets.TargetReps,
    TargetWeightKg = targets.TargetWeightKg
FROM dbo.PlanExercises pe
INNER JOIN
(
    SELECT PlanExerciseId,
           COUNT(*) AS SetCount,
           MIN(TargetMinReps) AS TargetReps,
           MIN(TargetWeightKg) AS TargetWeightKg
    FROM dbo.PlanExerciseSets
    GROUP BY PlanExerciseId
) targets ON targets.PlanExerciseId = pe.Id;");

            migrationBuilder.AlterColumn<int>("Sets", "PlanExercises", type: "int", nullable: false, oldClrType: typeof(int), oldType: "int", oldNullable: true);
            migrationBuilder.AlterColumn<int>("TargetReps", "PlanExercises", type: "int", nullable: false, oldClrType: typeof(int), oldType: "int", oldNullable: true);
            migrationBuilder.AlterColumn<decimal>("TargetWeightKg", "PlanExercises", type: "decimal(7,2)", precision: 7, scale: 2, nullable: false, oldClrType: typeof(decimal), oldType: "decimal(7,2)", oldPrecision: 7, oldScale: 2, oldNullable: true);

            migrationBuilder.AddColumn<int>(
                name: "PlanExerciseId",
                table: "ExercisePerformances",
                type: "int",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SetNumber",
                table: "ExercisePerformances",
                type: "int",
                nullable: true);

            migrationBuilder.Sql(@"
UPDATE ep
SET PlanExerciseId = pes.PlanExerciseId,
    SetNumber = pes.SetNumber
FROM dbo.ExercisePerformances ep
INNER JOIN dbo.PlanExerciseSets pes ON pes.Id = ep.PlanExerciseSetId;

IF EXISTS (SELECT 1 FROM dbo.ExercisePerformances WHERE PlanExerciseId IS NULL OR SetNumber IS NULL)
    THROW 51005, 'Cannot restore the legacy performance association.', 1;");

            migrationBuilder.AlterColumn<int>("PlanExerciseId", "ExercisePerformances", type: "int", nullable: false, oldClrType: typeof(int), oldType: "int", oldNullable: true);
            migrationBuilder.AlterColumn<int>("SetNumber", "ExercisePerformances", type: "int", nullable: false, oldClrType: typeof(int), oldType: "int", oldNullable: true);

            migrationBuilder.DropForeignKey(
                name: "FK_ExercisePerformances_PlanExerciseSets_PlanExerciseSetId",
                table: "ExercisePerformances");

            migrationBuilder.DropIndex(
                name: "IX_ExercisePerformances_PlanExerciseSetId",
                table: "ExercisePerformances");

            migrationBuilder.DropIndex(
                name: "IX_ExercisePerformances_WorkoutSessionId_PlanExerciseSetId",
                table: "ExercisePerformances");

            migrationBuilder.DropColumn(name: "PlanExerciseSetId", table: "ExercisePerformances");

            migrationBuilder.DropCheckConstraint("CK_PlanDays_SessionsPerWeek_Positive", "PlanDays");
            migrationBuilder.DropColumn(name: "SessionsPerWeek", table: "PlanDays");

            migrationBuilder.CreateIndex(
                name: "IX_ExercisePerformances_PlanExerciseId",
                table: "ExercisePerformances",
                column: "PlanExerciseId");

            migrationBuilder.CreateIndex(
                name: "IX_ExercisePerformances_WorkoutSessionId_PlanExerciseId_SetNumber",
                table: "ExercisePerformances",
                columns: new[] { "WorkoutSessionId", "PlanExerciseId", "SetNumber" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_ExercisePerformances_PlanExercises_PlanExerciseId",
                table: "ExercisePerformances",
                column: "PlanExerciseId",
                principalTable: "PlanExercises",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.DropTable(name: "PlanExerciseSets");
        }
    }
}
