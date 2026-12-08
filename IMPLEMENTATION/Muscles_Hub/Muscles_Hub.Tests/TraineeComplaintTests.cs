using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Complaints;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;
using Xunit;

namespace Muscles_Hub.Tests;

public class TraineeComplaintTests
{
    private ApplicationDbContext CreateInMemoryContext(string dbName)
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: dbName)
            .Options;

        return new ApplicationDbContext(options);
    }

    [Fact]
    public async Task SubmitComplaint_InitialAuditEntry_HasNullPreviousStatus()
    {
        using var context = CreateInMemoryContext(nameof(SubmitComplaint_InitialAuditEntry_HasNullPreviousStatus));

        var trainee = new ApplicationUser { Id = 501, FullName = "Trainee Complainant" };
        var coach = new ApplicationUser { Id = 601, FullName = "Coach Target" };
        var traineeRole = new IdentityRole<int> { Id = 1, Name = "Trainee" };
        var coachRole = new IdentityRole<int> { Id = 2, Name = "Coach" };

        context.Users.AddRange(trainee, coach);
        context.Roles.AddRange(traineeRole, coachRole);
        context.UserRoles.Add(new IdentityUserRole<int> { UserId = 501, RoleId = 1 });
        context.UserRoles.Add(new IdentityUserRole<int> { UserId = 601, RoleId = 2 });
        await context.SaveChangesAsync();

        var service = new TraineeComplaintService(context);
        var complaint = await service.SubmitComplaintAsync(501, new CreateComplaintDto
        {
            CoachId = 601,
            Subject = "Unresponsive Coach",
            Description = "Coach has not replied to messages for 2 weeks."
        });

        Assert.Equal(ComplaintStatus.Submitted, complaint.Status);
        Assert.Single(complaint.AuditEntries);

        var initialAudit = complaint.AuditEntries[0];
        Assert.Null(initialAudit.PreviousStatus);
        Assert.Equal(ComplaintStatus.Submitted, initialAudit.NewStatus);
        Assert.Equal(ComplaintActionType.Submission, initialAudit.ActionType);
        Assert.Equal("Trainee", initialAudit.ActorRole);
    }

    [Fact]
    public async Task ReopenComplaint_ClearsAllThreeResolutionFields_AndRecordsReopenedAudit()
    {
        using var context = CreateInMemoryContext(nameof(ReopenComplaint_ClearsAllThreeResolutionFields_AndRecordsReopenedAudit));

        var trainee = new ApplicationUser { Id = 502, FullName = "Trainee Reopener" };
        var coach = new ApplicationUser { Id = 602, FullName = "Coach Target 2" };
        var admin = new ApplicationUser { Id = 702, FullName = "Admin User" };
        context.Users.AddRange(trainee, coach, admin);

        var complaint = new TraineeComplaint
        {
            Id = 10,
            TraineeId = 502,
            CoachId = 602,
            Subject = "Billing Dispute",
            Description = "Charged twice for monthly subscription.",
            Status = ComplaintStatus.Resolved,
            AdminResolution = "Refund processed.",
            ResolvedByAdminId = 702,
            ResolvedAtUtc = DateTime.UtcNow.AddDays(-1),
            CreatedAtUtc = DateTime.UtcNow.AddDays(-5),
            UpdatedAtUtc = DateTime.UtcNow.AddDays(-1)
        };

        context.TraineeComplaints.Add(complaint);
        await context.SaveChangesAsync();

        var service = new TraineeComplaintService(context);

        // Admin reopens complaint
        var updated = await service.UpdateComplaintStatusAsync(702, 10, new UpdateComplaintStatusDto
        {
            NewStatus = ComplaintStatus.UnderReview,
            ResolutionNotes = "Reopening because trainee states refund was not received."
        });

        // 1. Status updated to UnderReview
        Assert.Equal(ComplaintStatus.UnderReview, updated.Status);

        // 2. All resolution fields strictly cleared
        Assert.Null(updated.AdminResolution);
        Assert.Null(updated.ResolvedAtUtc);
        Assert.Null(updated.ResolvedByAdminId);

        // 3. Audit entry records ActionType.Reopened
        Assert.Single(updated.AuditEntries);
        var audit = updated.AuditEntries[0];
        Assert.Equal(ComplaintStatus.Resolved, audit.PreviousStatus);
        Assert.Equal(ComplaintStatus.UnderReview, audit.NewStatus);
        Assert.Equal(ComplaintActionType.Reopened, audit.ActionType);
        Assert.Contains("refund was not received", audit.ResolutionNotes);
    }

    [Fact]
    public async Task InvalidTransition_ResolvedToSubmitted_ThrowsBadRequestException()
    {
        using var context = CreateInMemoryContext(nameof(InvalidTransition_ResolvedToSubmitted_ThrowsBadRequestException));

        var admin = new ApplicationUser { Id = 703, FullName = "Admin User 3" };
        context.Users.Add(admin);

        var complaint = new TraineeComplaint
        {
            Id = 20,
            TraineeId = 503,
            CoachId = 603,
            Subject = "Test Dispute",
            Description = "Test details",
            Status = ComplaintStatus.Resolved,
            AdminResolution = "Resolved note",
            ResolvedByAdminId = 703,
            ResolvedAtUtc = DateTime.UtcNow
        };
        context.TraineeComplaints.Add(complaint);
        await context.SaveChangesAsync();

        var service = new TraineeComplaintService(context);

        await Assert.ThrowsAsync<BadRequestException>(() =>
            service.UpdateComplaintStatusAsync(703, 20, new UpdateComplaintStatusDto
            {
                NewStatus = ComplaintStatus.Submitted
            }));
    }

    [Fact]
    public async Task CoachRole_CannotAccessComplaints_ThrowsForbiddenException()
    {
        using var context = CreateInMemoryContext(nameof(CoachRole_CannotAccessComplaints_ThrowsForbiddenException));

        var complaint = new TraineeComplaint
        {
            Id = 30,
            TraineeId = 504,
            CoachId = 604,
            Subject = "Coach Privacy Dispute",
            Description = "Private issue",
            Status = ComplaintStatus.Submitted
        };
        context.TraineeComplaints.Add(complaint);
        await context.SaveChangesAsync();

        var service = new TraineeComplaintService(context);

        // Coach attempting to view complaint
        await Assert.ThrowsAsync<ForbiddenException>(() =>
            service.GetComplaintByIdAsync(30, 604, "Coach"));
    }
}
