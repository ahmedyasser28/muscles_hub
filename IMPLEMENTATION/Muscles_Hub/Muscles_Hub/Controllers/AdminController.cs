using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

[ApiController]
[Route("api/admin/users")]
[Authorize(Policy = "RequireAdmin")]
public class AdminController : ControllerBase
{
    private readonly IAdminUserService _adminUserService;

    public AdminController(IAdminUserService adminUserService)
    {
        _adminUserService = adminUserService;
    }

    [HttpGet]
    public async Task<IActionResult> GetTrainees()
    {
        var trainees = await _adminUserService.GetTraineesAsync();
        return Ok(trainees.Select(user => new
        {
            user.Id,
            user.Email,
            user.FullName
        }));
    }

    [HttpGet("coaches")]
    public async Task<IActionResult> GetCoaches()
    {
        var coaches = await _adminUserService.GetCoachesAsync();
        return Ok(coaches.Select(user => new
        {
            user.Id,
            user.Email,
            user.FullName
        }));
    }

    [HttpPost("{userId:int}/make-coach")]
    public async Task<IActionResult> PromoteTraineeToCoach(int userId)
    {
        var user = await _adminUserService.PromoteTraineeToCoachAsync(userId);
        if (user == null) return NotFound();

        return Ok(new
        {
            user.Id,
            user.Email,
            user.FullName,
            Role = "Coach"
        });
    }

    [HttpDelete("{userId:int}")]
    public async Task<IActionResult> DeleteAccount(int userId)
    {
        var result = await _adminUserService.DeleteAccountAsync(userId);
        return result switch
        {
            AdminUserDeletionResult.Deleted => NoContent(),
            AdminUserDeletionResult.NotFound => NotFound(),
            AdminUserDeletionResult.ProtectedAdmin => Conflict(new { message = "Admin accounts cannot be deleted through this endpoint." }),
            AdminUserDeletionResult.UnsupportedRole => BadRequest(new { message = "Only Coach and Trainee accounts can be deleted here." }),
            AdminUserDeletionResult.HasRelatedRecords => Conflict(new { message = "This account has plans, exercises, or workout history. Preserve those records before deleting the account." }),
            _ => StatusCode(StatusCodes.Status500InternalServerError)
        };
    }
}
