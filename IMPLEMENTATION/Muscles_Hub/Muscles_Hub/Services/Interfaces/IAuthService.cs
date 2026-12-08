using Muscles_Hub.DTOs.Auth;

namespace Muscles_Hub.Services.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterTraineeAsync(RegisterTraineeDto dto);
    Task<AuthResponseDto> LoginAsync(LoginDto dto);
    Task<AuthResponseDto> GetProfileStatusAsync(int userId);
}
