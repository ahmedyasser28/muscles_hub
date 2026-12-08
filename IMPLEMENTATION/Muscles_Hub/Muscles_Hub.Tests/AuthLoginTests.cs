using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Auth;
using Muscles_Hub.Models;
using Muscles_Hub.Services;
using Xunit;

namespace Muscles_Hub.Tests;

public sealed class AuthLoginTests : IAsyncDisposable
{
    private readonly ApplicationDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole<int>> _roleManager;
    private readonly IConfiguration _configuration;
    private readonly AuthService _authService;

    public AuthLoginTests()
    {
        var options = new DbContextOptionsBuilder<ApplicationDbContext>()
            .UseInMemoryDatabase(databaseName: "AuthLoginTests_" + Guid.NewGuid().ToString("N"))
            .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
            .Options;

        _context = new ApplicationDbContext(options);

        var userStore = new UserStore<ApplicationUser, IdentityRole<int>, ApplicationDbContext, int>(_context);
        var services = new ServiceCollection().BuildServiceProvider();
        _userManager = new UserManager<ApplicationUser>(
            userStore,
            Options.Create(new IdentityOptions()),
            new PasswordHasher<ApplicationUser>(),
            [new UserValidator<ApplicationUser>()],
            [new PasswordValidator<ApplicationUser>()],
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            services,
            NullLogger<UserManager<ApplicationUser>>.Instance);

        var roleStore = new RoleStore<IdentityRole<int>, ApplicationDbContext, int>(_context);
        _roleManager = new RoleManager<IdentityRole<int>>(
            roleStore,
            [new RoleValidator<IdentityRole<int>>()],
            new UpperInvariantLookupNormalizer(),
            new IdentityErrorDescriber(),
            NullLogger<RoleManager<IdentityRole<int>>>.Instance);

        var inMemorySettings = new Dictionary<string, string?>
        {
            { "Jwt:Key", "SuperSecretTestingAuthTokenKeyAtLeast32BytesLong!" },
            { "Jwt:Issuer", "Muscles_Hub_API" },
            { "Jwt:Audience", "Muscles_Hub_Client" },
            { "Jwt:DurationInMinutes", "60" }
        };
        _configuration = new ConfigurationBuilder().AddInMemoryCollection(inMemorySettings).Build();

        _authService = new AuthService(_userManager, _roleManager, _configuration);
    }

    private async Task SeedRoleAndUserAsync(string email, string password, string roleName, DateTimeOffset? lockoutEnd = null)
    {
        if (!await _roleManager.RoleExistsAsync(roleName))
        {
            await _roleManager.CreateAsync(new IdentityRole<int>(roleName));
        }

        var user = new ApplicationUser
        {
            UserName = email,
            Email = email,
            FullName = "Test " + roleName,
            CreatedAtUtc = DateTime.UtcNow,
            LockoutEnabled = true,
            LockoutEnd = lockoutEnd
        };

        var result = await _userManager.CreateAsync(user, password);
        Assert.True(result.Succeeded, "User creation should succeed");

        var roleResult = await _userManager.AddToRoleAsync(user, roleName);
        Assert.True(roleResult.Succeeded, "Role assignment should succeed");
    }

    [Fact]
    public async Task LoginAsync_ActiveAccount_SucceedsAndReturnsJwtToken()
    {
        // 1. Active account with null LockoutEnd succeeds
        const string email = "active@test.com";
        const string password = "Password123!";
        await SeedRoleAndUserAsync(email, password, "Trainee", lockoutEnd: null);

        var response = await _authService.LoginAsync(new LoginDto { Email = email, Password = password });

        Assert.NotNull(response);
        Assert.NotNull(response.Token);
        Assert.NotEmpty(response.Token);
        Assert.Equal(email, response.Email);
        Assert.Equal("Trainee", response.Role);
        Assert.True(response.ExpiresAtUtc > DateTime.UtcNow);
    }

    [Fact]
    public async Task LoginAsync_CurrentlyLockedAccount_ThrowsUnauthorizedExceptionWithoutJwt()
    {
        // 2. Currently locked account (future LockoutEnd) is rejected with generic error and NO token
        const string email = "locked@test.com";
        const string password = "Password123!";
        await SeedRoleAndUserAsync(email, password, "Coach", lockoutEnd: DateTimeOffset.UtcNow.AddHours(2));

        var ex = await Assert.ThrowsAsync<UnauthorizedAccessException>(() =>
            _authService.LoginAsync(new LoginDto { Email = email, Password = password }));

        Assert.Equal("Invalid email or password.", ex.Message);
    }

    [Fact]
    public async Task LoginAsync_ExpiredLockoutAccount_SucceedsAndReturnsJwtToken()
    {
        // 3. Expired lockout (past LockoutEnd) succeeds and returns JWT
        const string email = "expired_lock@test.com";
        const string password = "Password123!";
        await SeedRoleAndUserAsync(email, password, "Trainee", lockoutEnd: DateTimeOffset.UtcNow.AddHours(-1));

        var response = await _authService.LoginAsync(new LoginDto { Email = email, Password = password });

        Assert.NotNull(response);
        Assert.NotNull(response.Token);
        Assert.NotEmpty(response.Token);
        Assert.Equal(email, response.Email);
        Assert.Equal("Trainee", response.Role);
    }

    [Fact]
    public async Task IsAccountActive_AuthoritativePredicate_ReflectsIdentityLockoutStateAccurately()
    {
        // 4. Authoritative check returns true for null or past lockout, false for future lockout and null user
        Assert.False(AuthService.IsAccountActive(null));

        var lockedUser = new ApplicationUser { LockoutEnd = DateTimeOffset.UtcNow.AddMinutes(30) };
        Assert.False(AuthService.IsAccountActive(lockedUser));

        var expiredLockoutUser = new ApplicationUser { LockoutEnd = DateTimeOffset.UtcNow.AddMinutes(-5) };
        Assert.True(AuthService.IsAccountActive(expiredLockoutUser));

        var activeUser = new ApplicationUser { LockoutEnd = null };
        Assert.True(AuthService.IsAccountActive(activeUser));
    }

    public async ValueTask DisposeAsync()
    {
        await _context.DisposeAsync();
    }
}
