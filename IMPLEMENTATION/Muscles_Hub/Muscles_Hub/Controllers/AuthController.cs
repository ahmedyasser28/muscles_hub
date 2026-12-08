using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Auth;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IAuthService _authService;

    public AuthController(IAuthService _authService)
    {
        this._authService = _authService;
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterTraineeDto dto)
    {
        var result = await _authService.RegisterTraineeAsync(dto);
        return Ok(result);
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginDto dto)
    {
        var result = await _authService.LoginAsync(dto);
        return Ok(result);
    }

    [HttpGet("profile-status")]
    [Authorize]
    public async Task<IActionResult> GetProfileStatus()
    {
        var actorIdClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (!int.TryParse(actorIdClaim, out var userId))
            return Unauthorized();

        var result = await _authService.GetProfileStatusAsync(userId);
        return Ok(result);
    }
}
