using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Performance;
using Muscles_Hub.DTOs.Sessions;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
public class SessionsController : ControllerBase
{
    private readonly IWorkoutSessionService _sessionService;

    public SessionsController(IWorkoutSessionService sessionService)
    {
        _sessionService = sessionService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;
    private string GetUserRole() => User.FindFirst(ClaimTypes.Role)?.Value ?? string.Empty;

    [HttpPost("api/plans/{planId:int}/days/{dayId:int}/sessions")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> StartSession(int planId, int dayId)
    {
        var session = await _sessionService.StartSessionAsync(planId, dayId, GetUserId());
        return CreatedAtAction(nameof(GetSession), new { id = session.Id }, session);
    }

    [HttpGet("api/sessions")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetSessions()
    {
        return Ok(await _sessionService.GetSessionsAsync(GetUserId(), GetUserRole()));
    }

    [HttpGet("api/sessions/{id:int}")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetSession(int id)
    {
        var session = await _sessionService.GetSessionByIdAsync(id, GetUserId(), GetUserRole());
        if (session == null) return NotFound();
        return Ok(session);
    }

    [HttpGet("api/sessions/{id:int}/report")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetSessionReport(int id)
    {
        var report = await _sessionService.GetSessionReportAsync(id, GetUserId(), GetUserRole());
        if (report == null) return NotFound();
        return Ok(report);
    }

    [HttpPost("api/sessions/{id:int}/complete")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> CompleteSession(int id, [FromBody] CompleteWorkoutSessionDto dto)
    {
        var completed = await _sessionService.CompleteSessionAsync(id, dto, GetUserId());
        if (completed == null) return NotFound();
        return Ok(completed);
    }

    [HttpPost("api/sessions/{id:int}/performances")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> RecordPerformance(int id, [FromBody] RecordExercisePerformanceDto dto)
    {
        var performance = await _sessionService.RecordPerformanceAsync(id, dto, GetUserId());
        return Ok(performance);
    }

    [HttpPut("api/sessions/{id:int}/performances/{performanceId:int}")]
    [Authorize(Policy = "RequireTrainee")]
    public async Task<IActionResult> UpdatePerformance(int id, int performanceId, [FromBody] UpdateExercisePerformanceDto dto)
    {
        var updated = await _sessionService.UpdatePerformanceAsync(id, performanceId, dto, GetUserId());
        if (updated == null) return NotFound();
        return Ok(updated);
    }

    [HttpGet("api/sessions/{id:int}/performances")]
    [Authorize(Policy = "RequireCoachOrTrainee")]
    public async Task<IActionResult> GetSessionPerformances(int id)
    {
        var session = await _sessionService.GetSessionByIdAsync(id, GetUserId(), GetUserRole());
        if (session == null) return NotFound();
        return Ok(await _sessionService.GetSessionPerformancesAsync(id, GetUserId(), GetUserRole()));
    }
}
