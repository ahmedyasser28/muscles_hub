using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Auth;
using Muscles_Hub.Models;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole<int>> _roleManager;
    private readonly IConfiguration _configuration;
    private readonly ApplicationDbContext _db;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole<int>> roleManager,
        IConfiguration configuration,
        ApplicationDbContext db)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _configuration = configuration;
        _db = db;
    }

    public async Task<AuthResponseDto> RegisterTraineeAsync(RegisterTraineeDto dto)
    {
        var existingUser = await _userManager.FindByEmailAsync(dto.Email);
        if (existingUser != null)
        {
            throw new InvalidOperationException("User with this email already exists.");
        }

        if (!await _roleManager.RoleExistsAsync("Trainee"))
        {
            var roleResult = await _roleManager.CreateAsync(new IdentityRole<int>("Trainee"));
            if (!roleResult.Succeeded)
            {
                throw new InvalidOperationException("Trainee role is not available.");
            }
        }

        var user = new ApplicationUser
        {
            UserName = dto.Email,
            Email = dto.Email,
            FullName = dto.FullName,
            CreatedAtUtc = DateTime.UtcNow
        };

        var result = await _userManager.CreateAsync(user, dto.Password);
        if (!result.Succeeded)
        {
            var errors = string.Join("; ", result.Errors.Select(e => e.Description));
            throw new InvalidOperationException($"Registration failed: {errors}");
        }

        // Always assign Trainee role (never Coach via public registration)
        var assignmentResult = await _userManager.AddToRoleAsync(user, "Trainee");
        if (!assignmentResult.Succeeded)
        {
            await _userManager.DeleteAsync(user);
            throw new InvalidOperationException("Could not assign the Trainee role to the new account.");
        }

        return await GenerateAuthResponseAsync(user, new[] { "Trainee" });
    }

    public static bool IsAccountActive(ApplicationUser? user)
    {
        if (user == null) return false;
        if (user.LockoutEnd.HasValue && user.LockoutEnd.Value > DateTimeOffset.UtcNow)
            return false;
        return true;
    }

    public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
    {
        var user = await _userManager.FindByEmailAsync(dto.Email);
        if (user == null || !await _userManager.CheckPasswordAsync(user, dto.Password))
        {
            throw new UnauthorizedAccessException("Invalid email or password.");
        }

        if (!IsAccountActive(user))
        {
            throw new UnauthorizedAccessException("Invalid email or password.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        if (roles.Count == 0)
        {
            throw new UnauthorizedAccessException("This account has no assigned role.");
        }

        return await GenerateAuthResponseAsync(user, roles);
    }

    public async Task<AuthResponseDto> GetProfileStatusAsync(int userId)
    {
        var user = await _userManager.FindByIdAsync(userId.ToString());
        if (user == null || !IsAccountActive(user))
        {
            throw new UnauthorizedAccessException("Account is not active or does not exist.");
        }

        var roles = await _userManager.GetRolesAsync(user);
        return await GenerateAuthResponseAsync(user, roles);
    }

    public static string GetPrioritizedRole(IEnumerable<string> roles)
    {
        var roleList = roles.ToList();
        // Priority: Admin exemption takes priority over all. Otherwise, Coach takes priority over Trainee.
        if (roleList.Any(r => string.Equals(r, "Admin", StringComparison.OrdinalIgnoreCase)))
            return "Admin";
        if (roleList.Any(r => string.Equals(r, "Coach", StringComparison.OrdinalIgnoreCase)))
            return "Coach";
        if (roleList.Any(r => string.Equals(r, "Trainee", StringComparison.OrdinalIgnoreCase)))
            return "Trainee";
        return roleList.FirstOrDefault() ?? "Trainee";
    }

    public async Task<bool> IsProfileCompleteAsync(int userId, IEnumerable<string> roles)
    {
        var primaryRole = GetPrioritizedRole(roles);

        // 1. Admin Exemption: Admin accounts do not have a profile entity and are never redirected
        if (string.Equals(primaryRole, "Admin", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        // 2. Coach Role: Must have a CoachProfile with required professional credentials
        if (string.Equals(primaryRole, "Coach", StringComparison.OrdinalIgnoreCase))
        {
            var coachProfile = await _db.CoachProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.CoachId == userId);
            if (coachProfile == null) return false;
            // Title and at least one credential detail (specialties or bio)
            return !string.IsNullOrWhiteSpace(coachProfile.ProfessionalTitle) &&
                   (!string.IsNullOrWhiteSpace(coachProfile.Specialties) || !string.IsNullOrWhiteSpace(coachProfile.Bio));
        }

        // 3. Trainee Role: Must have a TraineeProfile with required fields (HeightCm > 0 and DateOfBirth)
        if (string.Equals(primaryRole, "Trainee", StringComparison.OrdinalIgnoreCase))
        {
            var traineeProfile = await _db.TraineeProfiles.AsNoTracking().FirstOrDefaultAsync(x => x.TraineeId == userId);
            if (traineeProfile == null) return false;
            return traineeProfile.HeightCm > 0 && traineeProfile.DateOfBirth != default;
        }

        return true;
    }

    private async Task<AuthResponseDto> GenerateAuthResponseAsync(ApplicationUser user, IEnumerable<string> roles)
    {
        var jwtKey = _configuration["Jwt:Key"] ?? "Default_Dev_Secret_Key_At_Least_32_Characters_Long!";
        var jwtIssuer = _configuration["Jwt:Issuer"] ?? "Muscles_Hub_API";
        var jwtAudience = _configuration["Jwt:Audience"] ?? "Muscles_Hub_Client";
        var durationMinutes = int.TryParse(_configuration["Jwt:DurationInMinutes"], out var d) ? d : 60;

        var primaryRole = GetPrioritizedRole(roles);
        var isProfileComplete = await IsProfileCompleteAsync(user.Id, roles);

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAtUtc = DateTime.UtcNow.AddMinutes(durationMinutes);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(ClaimTypes.Email, user.Email ?? string.Empty),
            new(ClaimTypes.Name, user.FullName),
            new("isProfileComplete", isProfileComplete ? "true" : "false")
        };

        // Add primary role first
        claims.Add(new Claim(ClaimTypes.Role, primaryRole));

        // Add any additional roles
        foreach (var role in roles)
        {
            if (!claims.Any(c => c.Type == ClaimTypes.Role && c.Value.Equals(role, StringComparison.OrdinalIgnoreCase)))
            {
                claims.Add(new Claim(ClaimTypes.Role, role));
            }
        }

        var token = new JwtSecurityToken(
            issuer: jwtIssuer,
            audience: jwtAudience,
            claims: claims,
            expires: expiresAtUtc,
            signingCredentials: creds
        );

        return new AuthResponseDto
        {
            Token = new JwtSecurityTokenHandler().WriteToken(token),
            UserId = user.Id,
            Email = user.Email ?? string.Empty,
            FullName = user.FullName,
            Role = primaryRole,
            ExpiresAtUtc = expiresAtUtc,
            IsProfileComplete = isProfileComplete
        };
    }
}
