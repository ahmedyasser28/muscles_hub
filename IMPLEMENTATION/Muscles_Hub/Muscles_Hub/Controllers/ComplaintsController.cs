using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Complaints;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
public class ComplaintsController : ControllerBase
{
    private readonly ITraineeComplaintService _complaintService;

    public ComplaintsController(ITraineeComplaintService complaintService)
    {
        _complaintService = complaintService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;
    private string GetUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

    [HttpPost("api/complaints")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> SubmitComplaint([FromBody] CreateComplaintDto dto)
    {
        var result = await _complaintService.SubmitComplaintAsync(GetUserId(), dto);
        return CreatedAtAction(nameof(GetComplaint), new { id = result.Id }, result);
    }

    [HttpGet("api/trainees/{traineeId:int}/complaints")]
    [Authorize(Policy = "RequireTraineeOrAdmin")]
    public async Task<IActionResult> GetTraineeComplaints(int traineeId)
    {
        var role = GetUserRole();
        if (role == "Trainee" && GetUserId() != traineeId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot access complaints for another trainee." });

        var complaints = await _complaintService.GetTraineeComplaintsAsync(traineeId);
        return Ok(complaints);
    }

    [HttpGet("api/complaints/{id:int}")]
    public async Task<IActionResult> GetComplaint(int id)
    {
        var complaint = await _complaintService.GetComplaintByIdAsync(id, GetUserId(), GetUserRole());
        return Ok(complaint);
    }

    [HttpGet("api/admin/complaints")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> GetAllComplaints([FromQuery] ComplaintStatus? status)
    {
        var complaints = await _complaintService.GetAllComplaintsAsync(status);
        return Ok(complaints);
    }

    [HttpPost("api/admin/complaints/{id:int}/status")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> UpdateComplaintStatus(int id, [FromBody] UpdateComplaintStatusDto dto)
    {
        var result = await _complaintService.UpdateComplaintStatusAsync(GetUserId(), id, dto);
        return Ok(result);
    }
}
