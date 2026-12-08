using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Plans;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class PlansController : ControllerBase
{
    private readonly ICoachingPlanService _planService;

    public PlansController(ICoachingPlanService planService)
    {
        _planService = planService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;
    private string GetUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

    [HttpGet]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetPlans()
    {
        return Ok(await _planService.GetPlansAsync(GetUserId(), GetUserRole()));
    }

    [HttpGet("{id:int}")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetPlan(int id)
    {
        var plan = await _planService.GetPlanByIdAsync(id, GetUserId(), GetUserRole());
        if (plan == null) return NotFound();
        return Ok(plan);
    }

    [HttpPost]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> CreatePlan([FromBody] CreateCoachingPlanDto dto)
    {
        var created = await _planService.CreatePlanAsync(dto, GetUserId());
        return CreatedAtAction(nameof(GetPlan), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> UpdatePlan(int id, [FromBody] UpdateCoachingPlanDto dto)
    {
        var updated = await _planService.UpdatePlanAsync(id, dto, GetUserId());
        if (updated == null) return NotFound();
        return Ok(updated);
    }

    [HttpPost("{id:int}/activate")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> ActivatePlan(int id)
    {
        var result = await _planService.ActivatePlanAsync(id, GetUserId());
        if (!result) return BadRequest();
        return Ok(new { message = "Plan activated successfully." });
    }

    [HttpPost("{id:int}/cancel")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> CancelPlan(int id)
    {
        var result = await _planService.CancelPlanAsync(id, GetUserId());
        if (!result) return BadRequest();
        return Ok(new { message = "Plan cancelled successfully." });
    }
}
