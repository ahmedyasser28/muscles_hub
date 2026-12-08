using Muscles_Hub.DTOs.Performance;
using Muscles_Hub.DTOs.Sessions;

namespace Muscles_Hub.Services.Interfaces;

public interface IWorkoutSessionService
{
    Task<WorkoutSessionResponseDto> StartSessionAsync(int planId, int dayId, int traineeId);
    Task<IEnumerable<WorkoutSessionResponseDto>> GetSessionsAsync(int userId, string role);
    Task<WorkoutSessionResponseDto?> GetSessionByIdAsync(int id, int userId, string role);
    Task<SessionReportDto?> GetSessionReportAsync(int id, int userId, string role);
    Task<WorkoutSessionResponseDto?> CompleteSessionAsync(int id, CompleteWorkoutSessionDto dto, int traineeId);

    Task<ExercisePerformanceResponseDto> RecordPerformanceAsync(int sessionId, RecordExercisePerformanceDto dto, int traineeId);
    Task<ExercisePerformanceResponseDto?> UpdatePerformanceAsync(int sessionId, int performanceId, UpdateExercisePerformanceDto dto, int traineeId);
    Task<IEnumerable<ExercisePerformanceResponseDto>> GetSessionPerformancesAsync(int sessionId, int userId, string role);
}
