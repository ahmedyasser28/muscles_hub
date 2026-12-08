using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Muscles_Hub.Migrations
{
    /// <inheritdoc />
    public partial class AddCoachTraineeRelationshipManagement : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "CoachAssignmentRequests",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    CoachId = table.Column<int>(type: "int", nullable: false),
                    RequestType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    CurrentCoachId = table.Column<int>(type: "int", nullable: true),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Notes = table.Column<string>(type: "nvarchar(1000)", maxLength: 1000, nullable: true),
                    RejectionReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    RespondedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    RowVersion = table.Column<byte[]>(type: "rowversion", rowVersion: true, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CoachAssignmentRequests", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CoachAssignmentRequests_AspNetUsers_CoachId",
                        column: x => x.CoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CoachAssignmentRequests_AspNetUsers_CurrentCoachId",
                        column: x => x.CurrentCoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CoachAssignmentRequests_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "CoachTraineeRelationships",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CoachId = table.Column<int>(type: "int", nullable: false),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    StartedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    EndedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    TerminationReason = table.Column<string>(type: "nvarchar(500)", maxLength: 500, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CoachTraineeRelationships", x => x.Id);
                    table.ForeignKey(
                        name: "FK_CoachTraineeRelationships_AspNetUsers_CoachId",
                        column: x => x.CoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_CoachTraineeRelationships_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TraineeComplaints",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    TraineeId = table.Column<int>(type: "int", nullable: false),
                    CoachId = table.Column<int>(type: "int", nullable: false),
                    RelationshipId = table.Column<int>(type: "int", nullable: true),
                    Subject = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(3000)", maxLength: 3000, nullable: false),
                    Status = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    AdminResolution = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    ResolvedByAdminId = table.Column<int>(type: "int", nullable: true),
                    ResolvedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TraineeComplaints", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TraineeComplaints_AspNetUsers_CoachId",
                        column: x => x.CoachId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TraineeComplaints_AspNetUsers_ResolvedByAdminId",
                        column: x => x.ResolvedByAdminId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TraineeComplaints_AspNetUsers_TraineeId",
                        column: x => x.TraineeId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TraineeComplaints_CoachTraineeRelationships_RelationshipId",
                        column: x => x.RelationshipId,
                        principalTable: "CoachTraineeRelationships",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "TraineeComplaintAuditEntries",
                columns: table => new
                {
                    Id = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ComplaintId = table.Column<int>(type: "int", nullable: false),
                    ActorId = table.Column<int>(type: "int", nullable: false),
                    ActorRole = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    PreviousStatus = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: true),
                    NewStatus = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ActionType = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    ResolutionNotes = table.Column<string>(type: "nvarchar(2000)", maxLength: 2000, nullable: true),
                    TimestampUtc = table.Column<DateTime>(type: "datetime2", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TraineeComplaintAuditEntries", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TraineeComplaintAuditEntries_AspNetUsers_ActorId",
                        column: x => x.ActorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_TraineeComplaintAuditEntries_TraineeComplaints_ComplaintId",
                        column: x => x.ComplaintId,
                        principalTable: "TraineeComplaints",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_CoachAssignmentRequests_Coach_Status",
                table: "CoachAssignmentRequests",
                columns: new[] { "CoachId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_CoachAssignmentRequests_CurrentCoachId",
                table: "CoachAssignmentRequests",
                column: "CurrentCoachId");


            migrationBuilder.CreateIndex(
                name: "IX_CoachAssignmentRequests_PendingTrainee",
                table: "CoachAssignmentRequests",
                column: "TraineeId",
                unique: true,
                filter: "[Status] = N'Pending'");

            migrationBuilder.CreateIndex(
                name: "IX_CoachAssignmentRequests_TraineeId",
                table: "CoachAssignmentRequests",
                column: "TraineeId");

            migrationBuilder.CreateIndex(
                name: "IX_CoachTraineeRelationships_ActiveTrainee",
                table: "CoachTraineeRelationships",
                column: "TraineeId",
                unique: true,
                filter: "[Status] = N'Active'");

            migrationBuilder.CreateIndex(
                name: "IX_CoachTraineeRelationships_Coach_Status",
                table: "CoachTraineeRelationships",
                columns: new[] { "CoachId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_CoachTraineeRelationships_TraineeId",
                table: "CoachTraineeRelationships",
                column: "TraineeId");
            migrationBuilder.CreateIndex(
                name: "IX_TraineeComplaintAuditEntries_ActorId",
                table: "TraineeComplaintAuditEntries",
                column: "ActorId");

            migrationBuilder.CreateIndex(
                name: "IX_TraineeComplaintAuditEntries_Complaint_Time",
                table: "TraineeComplaintAuditEntries",
                columns: new[] { "ComplaintId", "TimestampUtc" });

            migrationBuilder.CreateIndex(
                name: "IX_TraineeComplaints_Coach_Status",
                table: "TraineeComplaints",
                columns: new[] { "CoachId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_TraineeComplaints_RelationshipId",
                table: "TraineeComplaints",
                column: "RelationshipId");

            migrationBuilder.CreateIndex(
                name: "IX_TraineeComplaints_ResolvedByAdminId",
                table: "TraineeComplaints",
                column: "ResolvedByAdminId");

            migrationBuilder.CreateIndex(
                name: "IX_TraineeComplaints_Trainee_Status",
                table: "TraineeComplaints",
                columns: new[] { "TraineeId", "Status" });

            migrationBuilder.Sql(@"
                INSERT INTO [CoachTraineeRelationships] 
                    ([CoachId], [TraineeId], [Status], [StartedAtUtc], [CreatedAtUtc], [UpdatedAtUtc])
                SELECT 
                    p.[CoachId], 
                    p.[TraineeId], 
                    N'Active' AS [Status], 
                    MIN(CAST(p.[StartDate] AS DATETIME2)) AS [StartedAtUtc], 
                    SYSUTCDATETIME() AS [CreatedAtUtc], 
                    SYSUTCDATETIME() AS [UpdatedAtUtc]
                FROM [CoachingPlans] p
                WHERE NOT EXISTS (
                    SELECT 1 FROM [CoachTraineeRelationships] r 
                    WHERE r.[CoachId] = p.[CoachId] AND r.[TraineeId] = p.[TraineeId]
                )
                GROUP BY p.[CoachId], p.[TraineeId];
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "CoachAssignmentRequests");

            migrationBuilder.DropTable(
                name: "TraineeComplaintAuditEntries");

            migrationBuilder.DropTable(
                name: "TraineeComplaints");

            migrationBuilder.DropTable(
                name: "CoachTraineeRelationships");
        }
    }
}
