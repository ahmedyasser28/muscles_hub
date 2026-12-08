using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Relationships;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
public class AssignmentRequestsController : ControllerBase
{
    private readonly ICoachRelationshipService _relationshipService;

    public AssignmentRequestsController(ICoachRelationshipService relationshipService)
    {
        _relationshipService = relationshipService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;

    [HttpPost("api/requests")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> SubmitRequest([FromBody] CreateAssignmentRequestDto dto)
    {
        var result = await _relationshipService.SubmitAssignmentRequestAsync(GetUserId(), dto);
        return CreatedAtAction(nameof(GetMyPendingRequest), new { }, result);
    }

    [HttpGet("api/requests/my-pending")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> GetMyPendingRequest()
    {
        var request = await _relationshipService.GetPendingRequestForTraineeAsync(GetUserId());
        return Ok(request);
    }

    [HttpDelete("api/requests/{id:int}")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> CancelRequest(int id)
    {
        await _relationshipService.CancelAssignmentRequestAsync(GetUserId(), id);
        return Ok(new { message = "Request successfully cancelled." });
    }

    [HttpGet("api/coaches/{coachId:int}/requests")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> GetCoachRequests(int coachId, [FromQuery] AssignmentRequestStatus? status)
    {
        if (GetUserId() != coachId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot access requests for another coach." });

        var requests = await _relationshipService.GetCoachRequestsAsync(coachId, status);
        return Ok(requests);
    }

    [HttpPost("api/coaches/{coachId:int}/requests/{id:int}/accept")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> AcceptRequest(int coachId, int id)
    {
        if (GetUserId() != coachId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot accept requests for another coach." });

        var response = await _relationshipService.AcceptAssignmentRequestAsync(coachId, id);
        return Ok(response);
    }

    [HttpPost("api/coaches/{coachId:int}/requests/{id:int}/reject")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> RejectRequest(int coachId, int id, [FromBody] RejectAssignmentRequestDto dto)
    {
        if (GetUserId() != coachId)
            return StatusCode(StatusCodes.Status403Forbidden, new { message = "Cannot reject requests for another coach." });

        await _relationshipService.RejectAssignmentRequestAsync(coachId, id, dto.RejectionReason);
        return Ok(new { message = "Request successfully rejected." });
    }
}
