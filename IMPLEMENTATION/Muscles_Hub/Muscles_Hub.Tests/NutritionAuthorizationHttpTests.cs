using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.IdentityModel.Tokens;
using Muscles_Hub.Controllers;
using Muscles_Hub.Data;
using Muscles_Hub.DTOs.Nutrition;
using Muscles_Hub.Middleware;
using Muscles_Hub.Models;
using Muscles_Hub.Models.Enums;
using Muscles_Hub.Services;
using Muscles_Hub.Services.Interfaces;

namespace Muscles_Hub.Tests;

/// <summary>
/// Real Kestrel + MVC + JWT bearer + authorization + NutritionController/service tests.
/// Uses a uniquely named EF InMemory database and never connects to the configured application database.
/// </summary>
public sealed class NutritionAuthorizationHttpTests
{
    [Fact]
    public async Task NutritionHttpAuthorizationMatrix_ExercisesAllRoutesAndOwnershipBoundaries()
    {
        await using var api = await NutritionHttpApi.StartAsync();
        var client = api.Client;
        var paths = RouteCases();

        // No credentials, invalid credentials, and an expired JWT are challenged at every route template.
        foreach (var request in paths)
        {
            Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(client, request)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(client, request, api.Token(2, "Trainee", expired: true))).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(client, request, "not-a-jwt")).StatusCode);
        }

        // There are 32 route templates. The status route is exercised with both action values (33 route calls).
        Assert.Equal(33, paths.Count);

        // Owner, cross-owner, linked coach, unlinked coach, each historical status, Admin read-only, promoted Coach.
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/2/profile"), api.Token(2, "Trainee"))).StatusCode);
        foreach (var ownCollection in new[] { "trainees/2/assessments", "trainees/2/calculations", "trainees/2/plans", "trainees/2/intake-meals" })
            Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get(ownCollection), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Get("trainees/3/profile"), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/2/profile"), api.Token(1, "Coach"))).StatusCode);
        var coachAssessment = await SendAsync(client, Post("trainees/2/assessments", new
        {
            weightKg = 71m, deviceReportedBmrKcal = 1510m, measuredAtUtc = DateTime.UtcNow
        }), api.Token(1, "Coach"));
        Assert.Equal(HttpStatusCode.Created, coachAssessment.StatusCode);
        Assert.Equal(1, (await api.Db.InBodyAssessments.AsNoTracking().OrderByDescending(x => x.Id).FirstAsync()).RecordedByCoachId);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Get("trainees/2/profile"), api.Token(4, "Coach"))).StatusCode);
        foreach (var coachId in new[] { 7, 8, 9, 10 })
            Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/2/profile"), api.Token(coachId, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/2/profile"), api.Token(5, "Admin"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("coaches/1/profile"), api.Token(5, "Admin"))).StatusCode);

        var beforeProfile = await api.Db.TraineeProfiles.AsNoTracking().SingleAsync(x => x.TraineeId == 2);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Put("trainees/2/profile", new
        {
            dateOfBirth = "1992-01-01", heightCm = 171m, sexCategory = "", timeZoneId = "UTC"
        }), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Put("trainees/2/profile", new
        {
            dateOfBirth = "1992-01-01", heightCm = 171m
        }), api.Token(5, "Admin"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Put("trainees/6/profile", new
        {
            dateOfBirth = "1992-01-01", heightCm = 171m
        }), api.Token(6, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/6/profile"), api.Token(6, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/6/intake-meals"), api.Token(6, "Coach"))).StatusCode);
        var beforePromotedWrite = await api.SnapshotAsync();
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("trainees/6/intake-meals", new
        {
            mealNameSnapshot = "forbidden", consumedAtUtc = DateTime.UtcNow
        }), api.Token(6, "Coach"))).StatusCode);
        Assert.Equal(beforePromotedWrite, await api.SnapshotAsync());
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Put("trainees/2/profile", new
        {
            dateOfBirth = "1992-01-01", heightCm = 171m
        }), api.Token(4, "Coach"))).StatusCode);

        // Nested-ID substitution and unrelated child IDs must not cross plan, meal, intake, or assessment ownership.
        var beforeCrossTenant = await api.SnapshotAsync();
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Put("trainees/3/profile", new
        {
            dateOfBirth = "1990-01-01", heightCm = 180m
        }), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Get("plans/2/meals"), api.Token(1, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Put("plans/1/meals/2", new { name = "tamper", sortOrder = 0 }), api.Token(1, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Put("meals/1/foods/2", new
        {
            foodName = "tamper", quantity = 1, unit = "g", calories = 1, proteinGrams = 0, fatGrams = 0, carbohydrateGrams = 0
        }), api.Token(1, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Put("trainees/2/assessments/2", new
        {
            weightKg = 80, measuredAtUtc = DateTime.UtcNow
        }), api.Token(1, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Put("trainees/2/intake-meals/2", new
        {
            mealNameSnapshot = "tamper", consumedAtUtc = DateTime.UtcNow
        }), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Put("intake-meals/1/foods/2", new
        {
            foodNameSnapshot = "tamper", quantity = 1, unit = "g", calories = 1, proteinGrams = 0, fatGrams = 0, carbohydrateGrams = 0
        }), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(beforeCrossTenant, await api.SnapshotAsync());

        // Coach assignment is required, including for confirmation and nested plan operations.
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Post("trainees/2/calculations", new
        {
            inBodyAssessmentId = 2, activityFactor = 1.2m, goalAdjustmentPercent = 0, proteinFactorGPerKg = 1.5m, fatFactorGPerKg = 0.8m
        }), api.Token(1, "Coach"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Post("calculations/1/confirm"), api.Token(4, "Coach"))).StatusCode);
        // EF InMemory does not implement ExecuteUpdateAsync. Record that provider limitation explicitly;
        // the real configured SQL Server provider must be used to verify successful/one-time confirmation.
        var inMemoryConfirmation = await SendAsync(client, Post("calculations/1/confirm"), api.Token(1, "Coach"));
        Assert.Equal(HttpStatusCode.BadRequest, inMemoryConfirmation.StatusCode);
        Assert.Contains("ExecuteUpdate", await inMemoryConfirmation.Content.ReadAsStringAsync(), StringComparison.OrdinalIgnoreCase);
        Assert.False((await api.Db.NutritionCalculations.AsNoTracking().SingleAsync(x => x.Id == 1)).IsConfirmed);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("calculations/2/confirm"), api.Token(5, "Admin"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Post("trainees/2/plans", new
        {
            nutritionCalculationId = 2, startDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10)
        }), api.Token(1, "Coach"))).StatusCode);

        // Admin can read sensitive data but every write category is denied with no database side effects.
        foreach (var readPath in new[] { "trainees/2/assessments", "trainees/2/calculations", "trainees/2/plans", "plans/1", "plans/1/meals", "trainees/2/intake-meals" })
            Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get(readPath), api.Token(5, "Admin"))).StatusCode);
        var before = await api.SnapshotAsync();
        var adminWrites = AdminWriteCases();
        foreach (var request in adminWrites)
        {
            var response = await SendAsync(client, request, api.Token(5, "Admin"));
            Assert.True(response.StatusCode is HttpStatusCode.Forbidden or HttpStatusCode.NotFound,
                $"Admin write {request.Method} {request.Path} unexpectedly returned {(int)response.StatusCode}.");
        }
        Assert.Equal(before, await api.SnapshotAsync());

        // Active-plan targets stay immutable; invalid IDs and denied tenant writes leave counts unchanged.
        var activePlanCalories = (await api.Db.NutritionPlans.AsNoTracking().SingleAsync(p => p.Id == 1)).TargetCalories;
        Assert.Equal(HttpStatusCode.BadRequest, (await SendAsync(client, Put("plans/1", new
        {
            targetCalories = 2500, proteinGrams = 100, fatGrams = 60, carbohydrateGrams = 250
        }), api.Token(1, "Coach"))).StatusCode);
        Assert.Equal(activePlanCalories, (await api.Db.NutritionPlans.AsNoTracking().SingleAsync(p => p.Id == 1)).TargetCalories);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Get("plans/999"), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await SendAsync(client, Delete("intake-foods/1"), api.Token(5, "Admin"))).StatusCode);
    }

    [Fact]
    public async Task NutritionProfileCreationAndMeEndpoint_EnforcesRoleOwnershipAndConflictRules()
    {
        await using var api = await NutritionHttpApi.StartAsync();
        var client = api.Client;

        var traineeBody = new { dateOfBirth = "1998-07-20", heightCm = 175m, sexCategory = "Male", timeZoneId = "Africa/Cairo" };
        var coachBody = new { professionalTitle = "Head Coach", bio = "Experienced fitness coach", qualifications = "B.Sc Sports Science", specialties = "Powerlifting" };

        // 1. Unauthenticated requests return 401
        Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(client, Post("trainees/profile", traineeBody))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(client, Post("coaches/profile", coachBody))).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await SendAsync(client, Get("me/profile"))).StatusCode);

        // 2. Trainee creates own profile successfully -> 201 Created
        var traineeCreateRes = await SendAsync(client, Post("trainees/profile", traineeBody), api.Token(11, "Trainee"));
        Assert.Equal(HttpStatusCode.Created, traineeCreateRes.StatusCode);
        var createdTrainee = await api.Db.TraineeProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.TraineeId == 11);
        Assert.NotNull(createdTrainee);
        Assert.Equal(175m, createdTrainee.HeightCm);
        Assert.Equal("Africa/Cairo", createdTrainee.TimeZoneId);

        // 3. Duplicate Trainee profile creation returns 409 Conflict
        var dupTraineeRes = await SendAsync(client, Post("trainees/profile", traineeBody), api.Token(11, "Trainee"));
        Assert.Equal(HttpStatusCode.Conflict, dupTraineeRes.StatusCode);

        // 4. Coach creates own profile successfully -> 201 Created
        var coachCreateRes = await SendAsync(client, Post("coaches/profile", coachBody), api.Token(12, "Coach"));
        Assert.Equal(HttpStatusCode.Created, coachCreateRes.StatusCode);
        var createdCoach = await api.Db.CoachProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.CoachId == 12);
        Assert.NotNull(createdCoach);
        Assert.Equal("Head Coach", createdCoach.ProfessionalTitle);

        // 5. Duplicate Coach profile creation returns 409 Conflict
        var dupCoachRes = await SendAsync(client, Post("coaches/profile", coachBody), api.Token(12, "Coach"));
        Assert.Equal(HttpStatusCode.Conflict, dupCoachRes.StatusCode);

        // 6. Cross-role creation forbidden -> 403 Forbidden
        // Trainee cannot create CoachProfile
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("coaches/profile", coachBody), api.Token(11, "Trainee"))).StatusCode);
        // Coach cannot create TraineeProfile
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("trainees/profile", traineeBody), api.Token(12, "Coach"))).StatusCode);
        // Admin cannot create either profile
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("trainees/profile", traineeBody), api.Token(5, "Admin"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("coaches/profile", coachBody), api.Token(5, "Admin"))).StatusCode);

        // 7. Client cannot create profile for another user -> 403 Forbidden
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("trainees/999/profile", traineeBody), api.Token(11, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await SendAsync(client, Post("coaches/999/profile", coachBody), api.Token(12, "Coach"))).StatusCode);

        // 8. Convenience GET api/nutrition/me/profile returns own profile
        var meTraineeRes = await SendAsync(client, Get("me/profile"), api.Token(11, "Trainee"));
        Assert.Equal(HttpStatusCode.OK, meTraineeRes.StatusCode);
        var meCoachRes = await SendAsync(client, Get("me/profile"), api.Token(12, "Coach"));
        Assert.Equal(HttpStatusCode.OK, meCoachRes.StatusCode);

        // 9. Existing user with profile (Trainee 2 and Coach 1)
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("me/profile"), api.Token(2, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("me/profile"), api.Token(1, "Coach"))).StatusCode);

        // 10. Existing GET and PUT continue working
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Get("trainees/11/profile"), api.Token(11, "Trainee"))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await SendAsync(client, Put("trainees/11/profile", new { dateOfBirth = "1998-07-20", heightCm = 176m, sexCategory = "Male", timeZoneId = "UTC" }), api.Token(11, "Trainee"))).StatusCode);
        Assert.Equal(176m, (await api.Db.TraineeProfiles.AsNoTracking().SingleAsync(p => p.TraineeId == 11)).HeightCm);
    }

    private static List<RequestCase> RouteCases()
    {
        var mealFood = new { foodName = "Food", quantity = 1m, unit = "g", calories = 1m, proteinGrams = 0m, carbohydrateGrams = 0m, fatGrams = 0m };
        var intakeLog = new { foodNameSnapshot = "Food", quantity = 1m, unit = "g", calories = 1m, proteinGrams = 0m, carbohydrateGrams = 0m, fatGrams = 0m };
        var meal = new { name = "Meal", sortOrder = 0 };
        var intake = new { mealNameSnapshot = "Meal", consumedAtUtc = DateTime.UtcNow };
        var assessment = new { weightKg = 70m, deviceReportedBmrKcal = 1500m, measuredAtUtc = DateTime.UtcNow };
        var profile = new { dateOfBirth = "1990-01-01", heightCm = 170m };
        var calc = new { inBodyAssessmentId = 1, activityFactor = 1.2m, goalAdjustmentPercent = 0m, proteinFactorGPerKg = 1.5m, fatFactorGPerKg = 0.8m };
        var plan = new { startDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10), targetCalories = 2000m, proteinGrams = 100m, fatGrams = 60m, carbohydrateGrams = 250m };
        return
        [
            Get("me/profile"),
            Get("trainees/2/profile"), Post("trainees/profile", profile), Put("trainees/2/profile", profile),
            Get("coaches/1/profile"), Post("coaches/profile", new { professionalTitle = "Coach" }), Put("coaches/1/profile", new { professionalTitle = "Coach" }),
            Get("trainees/2/assessments"), Post("trainees/2/assessments", assessment), Put("trainees/2/assessments/1", assessment),
            Post("trainees/2/calculations", calc), Get("trainees/2/calculations"), Post("calculations/1/confirm"),
            Get("trainees/2/plans"), Get("plans/1"), Post("trainees/2/plans", plan), Put("plans/1", plan),
            Post("plans/1/cancel"), Post("plans/1/activate"), Get("plans/1/meals"), Post("plans/1/meals", meal),
            Put("plans/1/meals/1", meal), Delete("plans/1/meals/1"), Post("meals/1/foods", mealFood),
            Put("meals/1/foods/1", mealFood), Delete("meals/1/foods/1"), Get("trainees/2/intake-meals"),
            Post("trainees/2/intake-meals", intake), Put("trainees/2/intake-meals/1", intake), Delete("trainees/2/intake-meals/1"),
            Post("intake-meals/1/foods", intakeLog), Put("intake-meals/1/foods/1", intakeLog), Delete("intake-foods/1")
        ];
    }

    private static List<RequestCase> AdminWriteCases() =>
    [
        Post("trainees/profile", new { dateOfBirth = "1990-01-01", heightCm = 170m }),
        Put("trainees/2/profile", new { dateOfBirth = "1990-01-01", heightCm = 170m }),
        Post("coaches/profile", new { professionalTitle = "Changed" }),
        Put("coaches/1/profile", new { professionalTitle = "Changed" }),
        Post("trainees/2/assessments", new { weightKg = 70m, measuredAtUtc = DateTime.UtcNow }),
        Put("trainees/2/assessments/1", new { weightKg = 71m, measuredAtUtc = DateTime.UtcNow }),
        Post("trainees/2/calculations", new { inBodyAssessmentId = 1, activityFactor = 1.2m, goalAdjustmentPercent = 0m, proteinFactorGPerKg = 1.5m, fatFactorGPerKg = 0.8m }),
        Post("calculations/1/confirm"),
        Post("trainees/2/plans", new { startDate = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10), targetCalories = 2000m, proteinGrams = 100m, fatGrams = 60m, carbohydrateGrams = 250m }),
        Put("plans/1", new { targetCalories = 2200m, proteinGrams = 100m, fatGrams = 60m, carbohydrateGrams = 250m }),
        Post("plans/1/cancel"), Post("plans/1/activate"), Post("plans/1/meals", new { name = "Admin meal" }),
        Put("plans/1/meals/1", new { name = "Admin update" }), Delete("plans/1/meals/1"),
        Post("meals/1/foods", new { foodName = "Admin food", quantity = 1m, unit = "g", calories = 1m, proteinGrams = 0m, carbohydrateGrams = 0m, fatGrams = 0m }),
        Put("meals/1/foods/1", new { foodName = "Changed", quantity = 1m, unit = "g", calories = 1m, proteinGrams = 0m, carbohydrateGrams = 0m, fatGrams = 0m }),
        Delete("meals/1/foods/1"), Post("trainees/2/intake-meals", new { mealNameSnapshot = "Admin", consumedAtUtc = DateTime.UtcNow }),
        Put("trainees/2/intake-meals/1", new { mealNameSnapshot = "Changed", consumedAtUtc = DateTime.UtcNow }),
        Delete("trainees/2/intake-meals/1"), Post("intake-meals/1/foods", new { foodNameSnapshot = "Admin", quantity = 1m, unit = "g", calories = 1m, proteinGrams = 0m, carbohydrateGrams = 0m, fatGrams = 0m }),
        Put("intake-meals/1/foods/1", new { foodNameSnapshot = "Changed", quantity = 1m, unit = "g", calories = 1m, proteinGrams = 0m, carbohydrateGrams = 0m, fatGrams = 0m }),
        Delete("intake-foods/1")
    ];

    private static RequestCase Get(string path) => new(HttpMethod.Get, path);
    private static RequestCase Post(string path, object? body = null) => new(HttpMethod.Post, path, body);
    private static RequestCase Put(string path, object? body) => new(HttpMethod.Put, path, body);
    private static RequestCase Delete(string path) => new(HttpMethod.Delete, path);

    private static async Task<HttpResponseMessage> SendAsync(HttpClient client, RequestCase request, string? token = null)
    {
        using var message = new HttpRequestMessage(request.Method, "/api/nutrition/" + request.Path);
        if (request.Body != null) message.Content = System.Net.Http.Json.JsonContent.Create(request.Body);
        if (token != null) message.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await client.SendAsync(message);
    }

    private sealed record RequestCase(HttpMethod Method, string Path, object? Body = null);

    private sealed class NutritionHttpApi : IAsyncDisposable
    {
        private const string Issuer = "Nutrition.Tests";
        private const string Audience = "Nutrition.Tests.Client";
        private const string Secret = "test_only_signing_key_not_for_any_real_environment_0123456789";
        private readonly WebApplication _app;
        public HttpClient Client { get; }
        public ApplicationDbContext Db { get; }

        private NutritionHttpApi(WebApplication app, HttpClient client, ApplicationDbContext db)
        {
            _app = app;
            Client = client;
            Db = db;
        }

        public string Token(int userId, string role, bool expired = false)
        {
            var signingKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Secret));
            var token = new JwtSecurityToken(Issuer, Audience,
                [new Claim(ClaimTypes.NameIdentifier, userId.ToString()), new Claim(ClaimTypes.Role, role)],
                notBefore: DateTime.UtcNow.AddMinutes(-5),
                expires: expired ? DateTime.UtcNow.AddMinutes(-1) : DateTime.UtcNow.AddMinutes(15),
                signingCredentials: new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256));
            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        public async Task<(int Profiles, int Assessments, int Calculations, int Plans, int Meals, int MealFoods, int IntakeMeals, int IntakeLogs)> SnapshotAsync() =>
            (await Db.TraineeProfiles.CountAsync(), await Db.InBodyAssessments.CountAsync(), await Db.NutritionCalculations.CountAsync(),
                await Db.NutritionPlans.CountAsync(), await Db.Meals.CountAsync(), await Db.MealFoods.CountAsync(),
                await Db.FoodIntakeMeals.CountAsync(), await Db.FoodIntakeLogs.CountAsync());

        public static async Task<NutritionHttpApi> StartAsync()
        {
            var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = "Testing" });
            var databaseName = "NutritionHttpTests_" + Guid.NewGuid().ToString("N");
            builder.WebHost.UseUrls("http://127.0.0.1:0");
            builder.Services.AddDbContext<ApplicationDbContext>(options => options.UseInMemoryDatabase(databaseName)
                .ConfigureWarnings(w => w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning)));
            builder.Services.AddIdentity<ApplicationUser, IdentityRole<int>>()
                .AddEntityFrameworkStores<ApplicationDbContext>().AddDefaultTokenProviders();
            builder.Services.AddAuthentication(options =>
            {
                options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
                options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
            }).AddJwtBearer(options =>
            {
                options.TokenValidationParameters = new TokenValidationParameters
                {
                    ValidateIssuer = true, ValidIssuer = Issuer,
                    ValidateAudience = true, ValidAudience = Audience,
                    ValidateLifetime = true, ClockSkew = TimeSpan.Zero,
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(Secret)),
                    RoleClaimType = ClaimTypes.Role,
                    NameClaimType = ClaimTypes.Name
                };
            });
            builder.Services.AddAuthorization();
            builder.Services.AddScoped<ICoachAuthorizationService, CoachAuthorizationService>();
            builder.Services.AddScoped<INutritionService, NutritionService>();
            builder.Services.AddControllers().AddApplicationPart(typeof(NutritionController).Assembly);

            var app = builder.Build();
            app.UseMiddleware<ExceptionHandlingMiddleware>();
            app.UseAuthentication();
            app.UseAuthorization();
            app.MapControllers();
            await app.StartAsync();

            var server = app.Services.GetRequiredService<IServer>();
            var address = server.Features.Get<IServerAddressesFeature>()!.Addresses.Single();
            var client = new HttpClient { BaseAddress = new Uri(address) };
            var db = app.Services.CreateScope().ServiceProvider.GetRequiredService<ApplicationDbContext>();
            await SeedAsync(db);
            return new NutritionHttpApi(app, client, db);
        }

        private static async Task SeedAsync(ApplicationDbContext db)
        {
            var roleNames = new[] { "Trainee", "Coach", "Admin" };
            var roleIds = new Dictionary<string, int>();
            for (var i = 0; i < roleNames.Length; i++)
            {
                roleIds[roleNames[i]] = i + 1;
                db.Roles.Add(new IdentityRole<int> { Id = i + 1, Name = roleNames[i], NormalizedName = roleNames[i].ToUpperInvariant() });
            }
            var userIds = new[] { 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 };
            foreach (var id in userIds)
                db.Users.Add(new ApplicationUser { Id = id, UserName = $"test{id}", NormalizedUserName = $"TEST{id}", Email = $"test{id}@example.test", NormalizedEmail = $"TEST{id}@EXAMPLE.TEST", FullName = $"Test {id}" });
            var userRoleRows = new List<IdentityUserRole<int>>();
            void InRole(int userId, string role) => userRoleRows.Add(new IdentityUserRole<int> { UserId = userId, RoleId = roleIds[role] });
            InRole(1, "Coach"); InRole(2, "Trainee"); InRole(3, "Trainee"); InRole(4, "Coach"); InRole(5, "Admin");
            InRole(6, "Coach"); InRole(7, "Coach"); InRole(8, "Coach"); InRole(9, "Coach"); InRole(10, "Coach");
            InRole(11, "Trainee"); InRole(12, "Coach");
            db.UserRoles.AddRange(userRoleRows);
            db.TraineeProfiles.AddRange(
                new TraineeProfile { Id = 1, TraineeId = 2, DateOfBirth = new DateOnly(1990, 1, 1), HeightCm = 170m },
                new TraineeProfile { Id = 2, TraineeId = 3, DateOfBirth = new DateOnly(1991, 1, 1), HeightCm = 171m },
                new TraineeProfile { Id = 3, TraineeId = 6, DateOfBirth = new DateOnly(1992, 1, 1), HeightCm = 172m });
            db.CoachProfiles.Add(new CoachProfile { Id = 1, CoachId = 1, ProfessionalTitle = "Coach" });
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            db.CoachingPlans.AddRange(
                Relationship(1, 1, 2, PlanStatus.Active, today.AddDays(-1), today.AddDays(30)),
                Relationship(2, 7, 2, PlanStatus.Draft, today.AddDays(-5), today.AddDays(5)),
                Relationship(3, 8, 2, PlanStatus.Cancelled, today.AddDays(-5), today.AddDays(5)),
                Relationship(4, 9, 2, PlanStatus.Completed, today.AddDays(-5), today.AddDays(5)),
                Relationship(5, 10, 2, PlanStatus.Active, today.AddDays(-20), today.AddDays(-10)));
            db.InBodyAssessments.AddRange(
                new InBodyAssessment { Id = 1, TraineeId = 2, WeightKg = 70m, DeviceReportedBmrKcal = 1500m, MeasuredAtUtc = DateTime.UtcNow },
                new InBodyAssessment { Id = 2, TraineeId = 3, WeightKg = 75m, DeviceReportedBmrKcal = 1600m, MeasuredAtUtc = DateTime.UtcNow });
            db.NutritionCalculations.AddRange(
                Calculation(1, 2, 1), Calculation(2, 3, 4), Calculation(3, 2, 1));
            db.NutritionPlans.AddRange(
                Plan(1, 2, today, NutritionPlanStatus.Active), Plan(2, 3, today, NutritionPlanStatus.Active));
            db.Meals.AddRange(new Meal { Id = 1, NutritionPlanId = 1, Name = "Trainee 2 meal" }, new Meal { Id = 2, NutritionPlanId = 2, Name = "Trainee 3 meal" });
            db.MealFoods.AddRange(Food(1, 1), Food(2, 2));
            db.FoodIntakeMeals.AddRange(
                IntakeMeal(1, 2, null), IntakeMeal(2, 3, null), IntakeMeal(3, 6, null));
            db.FoodIntakeLogs.AddRange(IntakeLog(1, 1), IntakeLog(2, 2), IntakeLog(3, 3));
            await db.SaveChangesAsync();
        }

        private static CoachingPlan Relationship(int id, int coach, int trainee, PlanStatus status, DateOnly start, DateOnly end) =>
            new() { Id = id, CoachId = coach, TraineeId = trainee, Name = $"Relationship {id}", Status = status, StartDate = start, EndDate = end };
        private static NutritionCalculation Calculation(int id, int trainee, int coach) => new()
        {
            Id = id, TraineeId = trainee, CoachId = coach, InBodyAssessmentId = trainee == 2 ? 1 : 2,
            InBodyAssessmentMeasuredAtUtc = DateTime.UtcNow, WeightKg = 70m, DeviceReportedBmrKcal = 1500m,
            ActivityFactor = 1.2m, GoalAdjustmentPercent = 0m, ProteinFactorGPerKg = 1.5m, FatFactorGPerKg = 0.8m,
            TdeeKcal = 1800m, TargetCalories = 1800m, ProteinGrams = 105m, FatGrams = 56m, CarbohydrateGrams = 224m,
            IsConfirmed = id == 3, ConfirmedByCoachId = id == 3 ? coach : null, ConfirmedAtUtc = id == 3 ? DateTime.UtcNow : null
        };
        private static NutritionPlan Plan(int id, int trainee, DateOnly today, NutritionPlanStatus status) => new()
        {
            Id = id, TraineeId = trainee, CoachId = trainee == 2 ? 1 : 4, StartDate = today.AddDays(-1),
            Status = status, TargetCalories = 2000m, ProteinGrams = 100m, FatGrams = 60m, CarbohydrateGrams = 250m
        };
        private static MealFood Food(int id, int mealId) => new() { Id = id, MealId = mealId, FoodName = "Food", Quantity = 1m, Unit = "g" };
        private static FoodIntakeMeal IntakeMeal(int id, int trainee, int? planned) => new() { Id = id, TraineeId = trainee, PlannedMealId = planned, MealNameSnapshot = "Meal", ConsumedAtUtc = DateTime.UtcNow };
        private static FoodIntakeLog IntakeLog(int id, int intakeMeal) => new() { Id = id, FoodIntakeMealId = intakeMeal, FoodNameSnapshot = "Food", Quantity = 1m, Unit = "g" };

        public async ValueTask DisposeAsync()
        {
            Client.Dispose();
            await _app.StopAsync();
            await _app.DisposeAsync();
        }
    }
}
