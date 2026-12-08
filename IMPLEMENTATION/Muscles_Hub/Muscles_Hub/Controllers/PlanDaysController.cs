using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.PlanDays;
using Muscles_Hub.DTOs.PlanExercises;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
[Route("api/plans/{planId:int}/days")]
public class PlanDaysController : ControllerBase
{
    private readonly IPlanDayService _planDayService;

    public PlanDaysController(IPlanDayService planDayService)
    {
        _planDayService = planDayService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;
    private string GetUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

    [HttpGet]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetPlanDays(int planId)
    {
        return Ok(await _planDayService.GetPlanDaysAsync(planId, GetUserId(), GetUserRole()));
    }

    [HttpPost]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> CreatePlanDay(int planId, [FromBody] CreatePlanDayDto dto)
    {
        var created = await _planDayService.CreatePlanDayAsync(planId, dto, GetUserId());
        return CreatedAtAction(nameof(GetPlanDay), new { planId, dayId = created.Id }, created);
    }

    [HttpGet("{dayId:int}")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetPlanDay(int planId, int dayId)
    {
        var day = await _planDayService.GetPlanDayByIdAsync(planId, dayId, GetUserId(), GetUserRole());
        if (day == null) return NotFound();
        return Ok(day);
    }

    [HttpPut("{dayId:int}")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> UpdatePlanDay(int planId, int dayId, [FromBody] UpdatePlanDayDto dto)
    {
        var updated = await _planDayService.UpdatePlanDayAsync(planId, dayId, dto, GetUserId());
        if (updated == null) return NotFound();
        return Ok(updated);
    }

    [HttpDelete("{dayId:int}")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> DeletePlanDay(int planId, int dayId)
    {
        var deleted = await _planDayService.DeletePlanDayAsync(planId, dayId, GetUserId());
        if (!deleted) return NotFound();
        return NoContent();
    }

    // Plan Exercise Endpoints
    [HttpGet("{dayId:int}/exercises")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetExercisesForDay(int planId, int dayId)
    {
        var day = await _planDayService.GetPlanDayByIdAsync(planId, dayId, GetUserId(), GetUserRole());
        if (day == null) return NotFound();
        return Ok(day.PlanExercises);
    }

    [HttpPost("{dayId:int}/exercises")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> AddExerciseToDay(int planId, int dayId, [FromBody] AddPlanExerciseDto dto)
    {
        var created = await _planDayService.AddExerciseToDayAsync(planId, dayId, dto, GetUserId());
        return Ok(created);
    }

    [HttpPut("{dayId:int}/exercises/{planExerciseId:int}")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> UpdatePlanExercise(int planId, int dayId, int planExerciseId, [FromBody] UpdatePlanExerciseDto dto)
    {
        var updated = await _planDayService.UpdatePlanExerciseAsync(planId, dayId, planExerciseId, dto, GetUserId());
        if (updated == null) return NotFound();
        return Ok(updated);
    }

    [HttpDelete("{dayId:int}/exercises/{planExerciseId:int}")]
    [Authorize(Policy = "RequireCoach")]
    public async Task<IActionResult> RemovePlanExercise(int planId, int dayId, int planExerciseId)
    {
        var deleted = await _planDayService.RemovePlanExerciseAsync(planId, dayId, planExerciseId, GetUserId());
        if (!deleted) return NotFound();
        return NoContent();
    }
}
