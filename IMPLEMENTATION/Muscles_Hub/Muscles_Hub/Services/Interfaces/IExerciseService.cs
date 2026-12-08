using Muscles_Hub.DTOs.Exercises;

namespace Muscles_Hub.Services.Interfaces;

public interface IExerciseService
{
    Task<IEnumerable<ExerciseResponseDto>> GetExercisesAsync(int coachId);
    Task<ExerciseResponseDto?> GetExerciseByIdAsync(int id, int coachId);
    Task<ExerciseResponseDto> CreateExerciseAsync(CreateExerciseDto dto, int coachId);
    Task<ExerciseResponseDto?> UpdateExerciseAsync(int id, UpdateExerciseDto dto, int coachId);
    Task<bool> DeleteExerciseAsync(int id, int coachId);
}
