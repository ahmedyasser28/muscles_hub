using System.Text;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using Muscles_Hub.Data;
using Muscles_Hub.Middleware;
using Muscles_Hub.Models;
using Muscles_Hub.Services;
using Muscles_Hub.Services.Interfaces;

var builder = WebApplication.CreateBuilder(args);

// Configure lowercase URLs for RESTful standard
builder.Services.AddRouting(options => options.LowercaseUrls = true);

// 1. Add Database Context
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") 
    ?? "Server=localhost;Database=MusclesHubDb;Trusted_Connection=True;MultipleActiveResultSets=true;TrustServerCertificate=True";

builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(connectionString));

// 2. Add ASP.NET Core Identity with int keys
builder.Services.AddIdentity<ApplicationUser, IdentityRole<int>>(options =>
{
    options.Password.RequireDigit = false;
    options.Password.RequireLowercase = true;
    options.Password.RequireUppercase = false;
    options.Password.RequireNonAlphanumeric = false;
    options.Password.RequiredLength = 6;
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();

// 3. Add JWT Authentication
var jwtKey = builder.Configuration["Jwt:Key"] ?? "Default_Dev_Secret_Key_At_Least_32_Characters_Long!";
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "Muscles_Hub_API";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "Muscles_Hub_Client";

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
        options.RequireHttpsMetadata = !builder.Environment.IsDevelopment();
    options.SaveToken = true;
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        RoleClaimType = System.Security.Claims.ClaimTypes.Role,
        NameClaimType = System.Security.Claims.ClaimTypes.Name,
        ValidIssuer = jwtIssuer,
        ValidAudience = jwtAudience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey))
    };
});

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("RequireAdmin", policy => policy.RequireAuthenticatedUser().RequireRole("Admin"));
    options.AddPolicy("RequireCoach", policy => policy.RequireAuthenticatedUser().RequireRole("Coach"));
    options.AddPolicy("RequireTrainee", policy => policy.RequireAuthenticatedUser().RequireRole("Trainee"));
    options.AddPolicy("RequireCoachOrAdmin", policy => policy.RequireAuthenticatedUser().RequireRole("Coach", "Admin"));
    options.AddPolicy("RequireTraineeOrAdmin", policy => policy.RequireAuthenticatedUser().RequireRole("Trainee", "Admin"));
    options.AddPolicy("RequireCoachOrTrainee", policy => policy.RequireAuthenticatedUser().RequireRole("Coach", "Trainee"));
});

// 4. Register Application Services
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IExerciseService, ExerciseService>();
builder.Services.AddScoped<ICoachingPlanService, CoachingPlanService>();
builder.Services.AddScoped<IPlanDayService, PlanDayService>();
builder.Services.AddScoped<IWorkoutSessionService, WorkoutSessionService>();
builder.Services.AddScoped<IProgressService, ProgressService>();
builder.Services.AddScoped<IAdminUserService, AdminUserService>();
builder.Services.AddScoped<INutritionService, NutritionService>();
builder.Services.AddScoped<ICoachAuthorizationService, CoachAuthorizationService>();
builder.Services.AddScoped<ICoachRelationshipService, CoachRelationshipService>();
builder.Services.AddScoped<ITraineeComplaintService, TraineeComplaintService>();

// 5. Add Controllers and Swagger / OpenAPI
builder.Services.AddControllers();

if (builder.Environment.IsDevelopment())
{
    builder.Services.AddCors(options =>
    {
        options.AddPolicy("AllowDevelopmentOrigins", policy =>
        {
            policy.WithOrigins("http://localhost:8081")
                  .AllowAnyHeader()
                  .AllowAnyMethod();
        });
    });
}
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Muscles_Hub API",
        Version = "v1",
        Description = "Personal Coaching and Workout Tracking System Web API"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter 'Bearer' [space] and then your valid JWT token.\r\n\r\nExample: \"Bearer eyJhbGciOi...\""
    });

    options.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type = ReferenceType.SecurityScheme,
                    Id = "Bearer"
                }
            },
            Array.Empty<string>()
        }
    });
});

var app = builder.Build();

// Create role records without creating privileged users. Public registration never assigns Coach or Admin.
using (var scope = app.Services.CreateScope())
{
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole<int>>>();
    foreach (var roleName in new[] { "Admin", "Coach", "Trainee" })
    {
        if (!await roleManager.RoleExistsAsync(roleName))
        {
            var result = await roleManager.CreateAsync(new IdentityRole<int>(roleName));
            if (!result.Succeeded)
            {
                throw new InvalidOperationException($"Could not initialize the {roleName} role: {string.Join("; ", result.Errors.Select(e => e.Description))}");
            }
        }
    }

    var bootstrapEnabled = builder.Configuration.GetValue<bool>("BootstrapAdmin:Enabled");
    var bootstrapEmail = builder.Configuration["BootstrapAdmin:Email"];
    var bootstrapPassword = builder.Configuration["BootstrapAdmin:Password"];
    if (bootstrapEnabled)
    {
        if (string.IsNullOrWhiteSpace(bootstrapEmail) || string.IsNullOrWhiteSpace(bootstrapPassword))
        {
            throw new InvalidOperationException("When BootstrapAdmin:Enabled is true, set both BootstrapAdmin:Email and BootstrapAdmin:Password.");
        }

        var userManager = scope.ServiceProvider.GetRequiredService<UserManager<ApplicationUser>>();
        var admins = await userManager.GetUsersInRoleAsync("Admin");
        if (admins.Count == 0)
        {
            var admin = await userManager.FindByEmailAsync(bootstrapEmail);
            if (admin != null)
            {
                throw new InvalidOperationException(
                    "The BootstrapAdmin email already belongs to an account. Bootstrap will not change existing accounts or roles; choose an unused email.");
            }

            admin = new ApplicationUser
            {
                UserName = bootstrapEmail,
                Email = bootstrapEmail,
                FullName = builder.Configuration["BootstrapAdmin:FullName"] ?? "System Administrator",
                CreatedAtUtc = DateTime.UtcNow
            };

            var createResult = await userManager.CreateAsync(admin, bootstrapPassword);
            if (!createResult.Succeeded)
            {
                throw new InvalidOperationException($"Could not create the initial Admin account: {string.Join("; ", createResult.Errors.Select(e => e.Description))}");
            }

            var addAdminResult = await userManager.AddToRoleAsync(admin, "Admin");
            if (!addAdminResult.Succeeded)
            {
                await userManager.DeleteAsync(admin);
                throw new InvalidOperationException("Could not assign the Admin role to the bootstrap account.");
            }

            app.Logger.LogWarning("Initial Admin created. Disable BootstrapAdmin:Enabled and remove BootstrapAdmin credentials from User Secrets or environment configuration.");
        }
        else
        {
            app.Logger.LogWarning("An Admin already exists; initial Admin bootstrap was skipped. Disable BootstrapAdmin:Enabled and remove BootstrapAdmin credentials from configuration.");
        }
    }
}

// 6. Configure HTTP Pipeline
app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Muscles_Hub API v1");
        c.RoutePrefix = "swagger";
    });
    app.UseCors("AllowDevelopmentOrigins");
}

if (!app.Environment.IsDevelopment())
{
    app.UseHttpsRedirection();
}

app.UseAuthentication();
app.UseAuthorization();

app.MapGet("/", () => Results.Redirect("/swagger"));
app.MapControllers();

app.Run();
