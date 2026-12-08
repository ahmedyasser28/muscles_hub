using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Authorize]
[Route("api/[controller]")]
public class CoachesController : ControllerBase
{
    private readonly ICoachRelationshipService _relationshipService;

    public CoachesController(ICoachRelationshipService relationshipService)
    {
        _relationshipService = relationshipService;
    }

    [HttpGet]
    public async Task<IActionResult> GetCoaches()
    {
        var coaches = await _relationshipService.GetAvailableCoachesAsync();
        return Ok(coaches);
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetCoach(int id)
    {
        var coach = await _relationshipService.GetCoachDetailsAsync(id);
        if (coach == null) return NotFound(new { message = "Coach not found." });
        return Ok(coach);
    }
}
