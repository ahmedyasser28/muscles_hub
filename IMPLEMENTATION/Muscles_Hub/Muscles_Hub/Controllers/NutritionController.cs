using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Muscles_Hub.DTOs.Nutrition;
using Muscles_Hub.Exceptions;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Controllers;

/// <summary>Nutrition, assessment, meal prescription and food-intake endpoints.</summary>
[ApiController]
[Authorize]
[Route("api/nutrition")]
public sealed class NutritionController : ControllerBase
{
    private readonly INutritionService _service;
    public NutritionController(INutritionService service) => _service = service;
    private int ActorId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : throw new UnauthorizedAccessException();
    private string Role => User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    /// <summary>Get the authenticated user's own profile based on their role.</summary>
    [HttpGet("me/profile")]
    public async Task<IActionResult> GetMyProfile() => Ok(await _service.GetMyProfileAsync(ActorId, Role));

    /// <summary>Read the trainee profile after owner, coach-plan, or admin authorization.</summary>
    [HttpGet("trainees/{traineeId:int}/profile")]
    public async Task<IActionResult> GetTraineeProfile(int traineeId) => Ok(await _service.GetTraineeProfileAsync(traineeId, ActorId, Role));

    /// <summary>Create a profile for the authenticated trainee.</summary>
    [HttpPost("trainees/profile")]
    [HttpPost("trainees/{traineeId:int}/profile")]
    public async Task<IActionResult> CreateTraineeProfile(UpdateTraineeProfileDto dto, int? traineeId = null)
    {
        if (traineeId.HasValue && traineeId.Value != ActorId)
            throw new ForbiddenException("You can only create your own trainee profile.");
        var result = await _service.CreateTraineeProfileAsync(ActorId, Role, dto);
        return CreatedAtAction(nameof(GetTraineeProfile), new { traineeId = ActorId }, result);
    }

    /// <summary>Create or update the authenticated trainee's profile.</summary>
    [HttpPut("trainees/{traineeId:int}/profile")]
    public async Task<IActionResult> SaveTraineeProfile(int traineeId, UpdateTraineeProfileDto dto) => Ok(await _service.SaveTraineeProfileAsync(traineeId, ActorId, Role, dto));

    /// <summary>Read a coach profile. Admin access is read-only.</summary>
    [HttpGet("coaches/{coachId:int}/profile")]
    public async Task<IActionResult> GetCoachProfile(int coachId) => Ok(await _service.GetCoachProfileAsync(coachId, ActorId, Role));

    /// <summary>Create a profile for the authenticated coach.</summary>
    [HttpPost("coaches/profile")]
    [HttpPost("coaches/{coachId:int}/profile")]
    public async Task<IActionResult> CreateCoachProfile(UpdateCoachProfileDto dto, int? coachId = null)
    {
        if (coachId.HasValue && coachId.Value != ActorId)
            throw new ForbiddenException("You can only create your own coach profile.");
        var result = await _service.CreateCoachProfileAsync(ActorId, Role, dto);
        return CreatedAtAction(nameof(GetCoachProfile), new { coachId = ActorId }, result);
    }

    /// <summary>Create or update the authenticated coach's profile.</summary>
    [HttpPut("coaches/{coachId:int}/profile")]
    public async Task<IActionResult> SaveCoachProfile(int coachId, UpdateCoachProfileDto dto) => Ok(await _service.SaveCoachProfileAsync(coachId, ActorId, Role, dto));

    /// <summary>List a trainee's historical assessments.</summary>
    [HttpGet("trainees/{traineeId:int}/assessments")]
    public async Task<IActionResult> GetAssessments(int traineeId) => Ok(await _service.GetAssessmentsAsync(traineeId, ActorId, Role));

    /// <summary>Record an InBody assessment for the trainee or a linked trainee.</summary>
    [HttpPost("trainees/{traineeId:int}/assessments")]
    public async Task<IActionResult> CreateAssessment(int traineeId, InBodyAssessmentRequestDto dto)
    {
        var result = await _service.SaveAssessmentAsync(traineeId, null, ActorId, Role, dto);
        return CreatedAtAction(nameof(GetAssessments), new { traineeId }, result);
    }

    /// <summary>Correct an existing assessment without erasing prior assessment records.</summary>
    [HttpPut("trainees/{traineeId:int}/assessments/{assessmentId:int}")]
    public async Task<IActionResult> UpdateAssessment(int traineeId, int assessmentId, InBodyAssessmentRequestDto dto) => Ok(await _service.SaveAssessmentAsync(traineeId, assessmentId, ActorId, Role, dto));

    /// <summary>Create an immutable nutrition calculation from a device-reported BMR assessment.</summary>
    [HttpPost("trainees/{traineeId:int}/calculations")]
    public async Task<IActionResult> Calculate(int traineeId, CalculateNutritionDto dto)
    {
        var result = await _service.CalculateAsync(traineeId, ActorId, Role, dto);
        return CreatedAtAction(nameof(GetCalculations), new { traineeId }, result);
    }

    /// <summary>List historical calculations for a trainee.</summary>
    [HttpGet("trainees/{traineeId:int}/calculations")]
    public async Task<IActionResult> GetCalculations(int traineeId) => Ok(await _service.GetCalculationsAsync(traineeId, ActorId, Role));

    /// <summary>Confirm a calculation once so it can be used as a nutrition-plan target source.</summary>
    [HttpPost("calculations/{calculationId:int}/confirm")]
    public async Task<IActionResult> ConfirmCalculation(int calculationId) => Ok(await _service.ConfirmCalculationAsync(calculationId, ActorId, Role));

    /// <summary>List a trainee's nutrition plans and target snapshots.</summary>
    [HttpGet("trainees/{traineeId:int}/plans")]
    public async Task<IActionResult> GetPlans(int traineeId) => Ok(await _service.GetPlansAsync(traineeId, ActorId, Role));

    [HttpGet("plans/{planId:int}")]
    public async Task<IActionResult> GetPlan(int planId) => Ok(await _service.GetPlanAsync(planId, ActorId, Role));

    /// <summary>Create a manual-target plan or a plan based on a confirmed calculation.</summary>
    [HttpPost("trainees/{traineeId:int}/plans")]
    public async Task<IActionResult> CreatePlan(int traineeId, CreateNutritionPlanDto dto)
    {
        var result = await _service.CreatePlanAsync(traineeId, ActorId, Role, dto);
        return CreatedAtAction(nameof(GetPlans), new { traineeId }, result);
    }

    [HttpPut("plans/{planId:int}")]
    public async Task<IActionResult> UpdatePlan(int planId, UpdateNutritionPlanDto dto) => Ok(await _service.UpdatePlanAsync(planId, ActorId, Role, dto));

    /// <summary>Activate an eligible scheduled plan or cancel a plan.</summary>
    [HttpPost("plans/{planId:int}/{statusAction}")]
    public async Task<IActionResult> ChangePlanStatus(int planId, string statusAction) => Ok(await _service.SetPlanStatusAsync(planId, ActorId, Role, statusAction.ToLowerInvariant()));

    /// <summary>List daily-template meals and prescribed nutrition for a plan.</summary>
    [HttpGet("plans/{planId:int}/meals")]
    public async Task<IActionResult> GetMeals(int planId) => Ok(await _service.GetMealsAsync(planId, ActorId, Role));

    /// <summary>Create or update a prescribed meal.</summary>
    [HttpPost("plans/{planId:int}/meals")]
    public async Task<IActionResult> CreateMeal(int planId, CreateMealDto dto)
    {
        var result = await _service.SaveMealAsync(planId, null, ActorId, Role, dto);
        return CreatedAtAction(nameof(GetMeals), new { planId }, result);
    }

    [HttpPut("plans/{planId:int}/meals/{mealId:int}")]
    public async Task<IActionResult> UpdateMeal(int planId, int mealId, CreateMealDto dto) => Ok(await _service.SaveMealAsync(planId, mealId, ActorId, Role, dto));

    [HttpDelete("plans/{planId:int}/meals/{mealId:int}")]
    public async Task<IActionResult> DeleteMeal(int planId, int mealId)
    {
        await _service.DeleteMealAsync(planId, mealId, ActorId, Role);
        return NoContent();
    }

    /// <summary>Create or update a prescribed food with manually entered nutrition values.</summary>
    [HttpPost("meals/{mealId:int}/foods")]
    public async Task<IActionResult> CreateMealFood(int mealId, MealFoodDto dto)
    {
        var result = await _service.SaveMealFoodAsync(mealId, null, ActorId, Role, dto);
        return StatusCode(StatusCodes.Status201Created, result);
    }

    [HttpPut("meals/{mealId:int}/foods/{foodId:int}")]
    public async Task<IActionResult> UpdateMealFood(int mealId, int foodId, MealFoodDto dto) => Ok(await _service.SaveMealFoodAsync(mealId, foodId, ActorId, Role, dto));

    [HttpDelete("meals/{mealId:int}/foods/{foodId:int}")]
    public async Task<IActionResult> DeleteMealFood(int mealId, int foodId)
    {
        await _service.DeleteMealFoodAsync(mealId, foodId, ActorId, Role);
        return NoContent();
    }

    /// <summary>List actual intake records for a trainee.</summary>
    [HttpGet("trainees/{traineeId:int}/intake-meals")]
    public async Task<IActionResult> GetIntake(int traineeId) => Ok(await _service.GetIntakeAsync(traineeId, ActorId, Role));

    /// <summary>Record an actual eating occasion; no active plan is required.</summary>
    [HttpPost("trainees/{traineeId:int}/intake-meals")]
    public async Task<IActionResult> CreateIntakeMeal(int traineeId, FoodIntakeMealDto dto)
    {
        var result = await _service.SaveIntakeMealAsync(traineeId, null, ActorId, Role, dto);
        return CreatedAtAction(nameof(GetIntake), new { traineeId }, result);
    }

    [HttpPut("trainees/{traineeId:int}/intake-meals/{intakeId:int}")]
    public async Task<IActionResult> UpdateIntakeMeal(int traineeId, int intakeId, FoodIntakeMealDto dto) => Ok(await _service.SaveIntakeMealAsync(traineeId, intakeId, ActorId, Role, dto));

    [HttpDelete("trainees/{traineeId:int}/intake-meals/{intakeId:int}")]
    public async Task<IActionResult> DeleteIntakeMeal(int traineeId, int intakeId)
    {
        if (traineeId != ActorId) return NotFound();
        await _service.DeleteIntakeMealAsync(intakeId, ActorId, Role);
        return NoContent();
    }

    /// <summary>Add an actual consumed food with its nutrition snapshot.</summary>
    [HttpPost("intake-meals/{intakeId:int}/foods")]
    public async Task<IActionResult> CreateIntakeFood(int intakeId, FoodIntakeLogDto dto) => Ok(await _service.SaveIntakeLogAsync(intakeId, null, ActorId, Role, dto));

    [HttpPut("intake-meals/{intakeId:int}/foods/{logId:int}")]
    public async Task<IActionResult> UpdateIntakeFood(int intakeId, int logId, FoodIntakeLogDto dto) => Ok(await _service.SaveIntakeLogAsync(intakeId, logId, ActorId, Role, dto));

    [HttpDelete("intake-foods/{logId:int}")]
    public async Task<IActionResult> DeleteIntakeFood(int logId)
    {
        await _service.DeleteIntakeLogAsync(logId, ActorId, Role);
        return NoContent();
    }
}
