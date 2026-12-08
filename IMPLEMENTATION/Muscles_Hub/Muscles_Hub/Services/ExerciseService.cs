using Microsoft.EntityFrameworkCore;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Exercises;
using Muscles_Hub.Models;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class ExerciseService : IExerciseService
{
    private readonly ApplicationDbContext _context;

    public ExerciseService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<IEnumerable<ExerciseResponseDto>> GetExercisesAsync(int coachId)
    {
        var query = _context.Exercises.AsNoTracking();

        query = query.Where(e => e.CreatedByCoachId == coachId);

        return await query
            .OrderBy(e => e.Name)
            .Select(e => new ExerciseResponseDto
            {
                Id = e.Id,
                Name = e.Name,
                Description = e.Description,
                CreatedByCoachId = e.CreatedByCoachId,
                CreatedAtUtc = e.CreatedAtUtc
            })
            .ToListAsync();
    }

    public async Task<ExerciseResponseDto?> GetExerciseByIdAsync(int id, int coachId)
    {
        var exercise = await _context.Exercises.AsNoTracking()
            .FirstOrDefaultAsync(e => e.Id == id && e.CreatedByCoachId == coachId);

        if (exercise == null) return null;

        return new ExerciseResponseDto
        {
            Id = exercise.Id,
            Name = exercise.Name,
            Description = exercise.Description,
            CreatedByCoachId = exercise.CreatedByCoachId,
            CreatedAtUtc = exercise.CreatedAtUtc
        };
    }

    public async Task<ExerciseResponseDto> CreateExerciseAsync(CreateExerciseDto dto, int coachId)
    {
        var exercise = new Exercise
        {
            Name = dto.Name,
            Description = dto.Description,
            CreatedByCoachId = coachId,
            CreatedAtUtc = DateTime.UtcNow
        };

        _context.Exercises.Add(exercise);
        await _context.SaveChangesAsync();

        return new ExerciseResponseDto
        {
            Id = exercise.Id,
            Name = exercise.Name,
            Description = exercise.Description,
            CreatedByCoachId = exercise.CreatedByCoachId,
            CreatedAtUtc = exercise.CreatedAtUtc
        };
    }

    public async Task<ExerciseResponseDto?> UpdateExerciseAsync(int id, UpdateExerciseDto dto, int coachId)
    {
        var exercise = await _context.Exercises
            .FirstOrDefaultAsync(e => e.Id == id && e.CreatedByCoachId == coachId);

        if (exercise == null) return null;

        exercise.Name = dto.Name;
        exercise.Description = dto.Description;

        await _context.SaveChangesAsync();

        return new ExerciseResponseDto
        {
            Id = exercise.Id,
            Name = exercise.Name,
            Description = exercise.Description,
            CreatedByCoachId = exercise.CreatedByCoachId,
            CreatedAtUtc = exercise.CreatedAtUtc
        };
    }

    public async Task<bool> DeleteExerciseAsync(int id, int coachId)
    {
        var exercise = await _context.Exercises
            .FirstOrDefaultAsync(e => e.Id == id && e.CreatedByCoachId == coachId);

        if (exercise == null) return false;

        // Restrictive deletion: Check if referenced by historical plan exercises
        var isUsed = await _context.PlanExercises.AnyAsync(pe => pe.ExerciseId == id);
        if (isUsed)
        {
            throw new InvalidOperationException("Cannot delete exercise that is referenced by coaching plans or workout history.");
        }

        _context.Exercises.Remove(exercise);
        await _context.SaveChangesAsync();
        return true;
    }
}
