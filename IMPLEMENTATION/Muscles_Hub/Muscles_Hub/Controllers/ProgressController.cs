using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class ProgressController : ControllerBase
{
    private readonly IProgressService _progressService;

    public ProgressController(IProgressService progressService)
    {
        _progressService = progressService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;

    [HttpGet("summary")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> GetSummary()
    {
        var summary = await _progressService.GetSummaryAsync(GetUserId());
        return Ok(summary);
    }

    [HttpGet("plans/{planId:int}")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetPlanProgress(int planId)
    {
        var progress = await _progressService.GetPlanProgressAsync(planId, GetUserId(), User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty);
        if (progress == null) return NotFound();
        return Ok(progress);
    }

    [HttpGet("plans/{planId:int}/overload-recommendations")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetPlanOverloadRecommendations(int planId)
    {
        var recommendations = await _progressService.GetPlanOverloadRecommendationsAsync(
            planId,
            GetUserId(),
            User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty);
        if (recommendations == null) return NotFound();
        return Ok(recommendations);
    }
}
