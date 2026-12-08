using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Relationships;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
public class CoachRelationshipsController : ControllerBase
{
    private readonly ICoachRelationshipService _relationshipService;

    public CoachRelationshipsController(ICoachRelationshipService relationshipService)
    {
        _relationshipService = relationshipService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;
    private string GetUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

    [HttpGet("api/coaches/{coachId:int}/trainees")]
    [Authorize(Policy = "RequireCoachOrAdmin")]
    public async Task<IActionResult> GetCoachTrainees(int coachId)
    {
        var role = GetUserRole();
        if (role == "Coach" && GetUserId() != coachId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot access athletes for another coach." });

        var trainees = await _relationshipService.GetCoachTraineesAsync(coachId);
        return Ok(trainees);
    }

    [HttpGet("api/trainees/{traineeId:int}/relationship-history")]
    [Authorize(Policy = "RequireTraineeOrAdmin")]
    public async Task<IActionResult> GetTraineeRelationshipHistory(int traineeId)
    {
        var role = GetUserRole();
        if (role == "Trainee" && GetUserId() != traineeId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot access history for another trainee." });

        var history = await _relationshipService.GetTraineeRelationshipHistoryAsync(traineeId);
        return Ok(history);
    }

    [HttpGet("api/trainees/{traineeId:int}/active-coach")]
    [Authorize(Policy = "RequireTraineeOrAdmin")]
    public async Task<IActionResult> GetActiveCoachForTrainee(int traineeId)
    {
        var role = GetUserRole();
        if (role == "Trainee" && GetUserId() != traineeId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot access active coach for another trainee." });

        var activeRel = await _relationshipService.GetActiveRelationshipForTraineeAsync(traineeId);
        return Ok(activeRel);
    }

    [HttpGet("api/admin/relationships")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> GetAllRelationships()
    {
        var list = await _relationshipService.GetAllRelationshipsAsync();
        return Ok(list);
    }

    [HttpPost("api/admin/relationships/assign")]
    [Authorize(Policy = "RequireAdmin")]
    public async Task<IActionResult> AdminAssignCoach([FromBody] AdminAssignCoachDto dto)
    {
        var result = await _relationshipService.AdminAssignOrTransferAsync(GetUserId(), dto);
        return Ok(result);
    }
}
