using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Exercises;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize(Policy = "RequireCoach")]
[Route("api/[controller]")]
public class ExercisesController : ControllerBase
{
    private readonly IExerciseService _exerciseService;

    public ExercisesController(IExerciseService exerciseService)
    {
        _exerciseService = exerciseService;
    }

    private int GetUserId() => int.TryParse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value, out var id) ? id : 0;

    [HttpGet]
    public async Task<IActionResult> GetExercises()
    {
        return Ok(await _exerciseService.GetExercisesAsync(GetUserId()));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetExercise(int id)
    {
        var exercise = await _exerciseService.GetExerciseByIdAsync(id, GetUserId());
        if (exercise == null) return NotFound();
        return Ok(exercise);
    }

    [HttpPost]
    public async Task<IActionResult> CreateExercise([FromBody] CreateExerciseDto dto)
    {
        var created = await _exerciseService.CreateExerciseAsync(dto, GetUserId());
        return CreatedAtAction(nameof(GetExercise), new { id = created.Id }, created);
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateExercise(int id, [FromBody] UpdateExerciseDto dto)
    {
        var updated = await _exerciseService.UpdateExerciseAsync(id, dto, GetUserId());
        if (updated == null) return NotFound();
        return Ok(updated);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteExercise(int id)
    {
        var deleted = await _exerciseService.DeleteExerciseAsync(id, GetUserId());
        if (!deleted) return NotFound();
        return NoContent();
    }
}
