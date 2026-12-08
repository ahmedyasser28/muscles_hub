# Muscles_Hub — .NET & C# Coding Standards

This document defines the coding standards, design principles, and architectural guidelines for developing the **Muscles_Hub** backend using .NET and C#.

---

## 1. C# Language & Syntax Standards

### 1.1 Language Version & Modern Features
- **Target Framework:** `.NET 10.0`
- **File-Scoped Namespaces:** Always use file-scoped namespaces to reduce nesting indentation:
  ```csharp
  // DO
  namespace Muscles_Hub.Services;

  // DON'T
  namespace Muscles_Hub.Services
  {
      ...
  }
  ```
- **Nullable Reference Types (`#nullable enable`):**
  - Project-level `<Nullable>enable</Nullable>` is enforced.
  - Explicitly mark optional properties with `?`:
    ```csharp
    public string? Description { get; set; }
    public DateTime? CompletedAtUtc { get; set; }
    ```
  - For non-nullable navigation properties initialized by EF Core, use `= null!;`:
    ```csharp
    public CoachingPlan CoachingPlan { get; set; } = null!;
    ```
- **Target-Typed `new()`:**
  - Use simplified `new()` when the type is explicit:
    ```csharp
    List<PlanDayResponseDto> days = new();
    ```

---

## 2. Architectural Guidelines & Separation of Concerns

### 2.1 Thin Controllers
- **Rule:** Controllers must contain **zero** business logic.
- **Responsibilities:**
  1. Receive HTTP request and bind DTOs.
  2. Extract the authenticated user's ID/Role from `User.Claims`.
  3. Call the corresponding Service method.
  4. Return the appropriate `IActionResult` (`Ok`, `CreatedAtAction`, `NoContent`, `NotFound`, `BadRequest`).

```csharp
// Example Controller Action
[HttpPost]
[Authorize(Roles = "Coach")]
public async Task<IActionResult> CreatePlan([FromBody] CreateCoachingPlanDto dto)
{
    var coachId = int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    var result = await _planService.CreatePlanAsync(dto, coachId);
    return CreatedAtAction(nameof(GetPlan), new { id = result.Id }, result);
}
```

### 2.2 Service Layer (Business Logic)
- **Responsibilities:**
  - Enforce cross-entity domain rules (e.g. `PlanDay` belongs to `CoachingPlan`).
  - Validate state machine transitions (e.g. `Draft` → `Active`, `InProgress` → `Completed`).
  - Verify ownership: Coaches only modify their own plans/exercises; Trainees only record their own workouts.
  - Protect historical records against illegal modification or deletion.

### 2.3 Data Layer (Entity Framework Core)
- Keep `ApplicationDbContext` lean by delegating entity mappings to dedicated `IEntityTypeConfiguration<T>` classes located in `Data/Configurations/`.
- Apply configurations using `modelBuilder.ApplyConfigurationsFromAssembly(...)`.

---

## 3. Asynchronous Programming Standards

- **Async All the Way:** Use `async` and `await` across all I/O-bound database operations:
  ```csharp
  // DO
  var plan = await _context.CoachingPlans.FirstOrDefaultAsync(p => p.Id == id);

  // NEVER USE .Result or .Wait() — causes thread pool starvation & deadlocks
  var plan = _context.CoachingPlans.FirstOrDefault(p => p.Id == id); // WRONG
  var plan = _context.CoachingPlans.FirstOrDefaultAsync(p => p.Id == id).Result; // FORBIDDEN
  ```
- **Async Method Suffix:** Every asynchronous method name must end with `Async` (`GetPlanByIdAsync`).

---

## 4. Entity Framework Core Best Practices

### 4.1 Read-Only Queries (`AsNoTracking`)
- For queries that only return data to the client and do not require change tracking, always use `.AsNoTracking()` to improve performance and lower memory usage:
  ```csharp
  var exercises = await _context.Exercises
      .AsNoTracking()
      .Where(e => e.CreatedByCoachId == coachId)
      .ToListAsync();
  ```

### 4.2 Avoid N+1 Queries
- Eager load required navigation properties using `.Include()` / `.ThenInclude()`, or project directly into DTOs using `.Select()`:
  ```csharp
  var plan = await _context.CoachingPlans
      .AsNoTracking()
      .Include(p => p.PlanDays)
          .ThenInclude(d => d.PlanExercises)
              .ThenInclude(pe => pe.Exercise)
      .FirstOrDefaultAsync(p => p.Id == planId);
  ```

### 4.3 Restrictive Delete Behavior
- Avoid cascade deletes on core workout history. Use `DeleteBehavior.Restrict` on relationships connecting:
  - `CoachingPlan` → `PlanDay`
  - `PlanDay` → `PlanExercise`
  - `PlanExercise` → `ExercisePerformance`
  - `WorkoutSession` → `ExercisePerformance`

---

## 5. Security & Authentication Standards

1. **Claims-Based Authorization:**
   - **Never trust client-supplied user IDs** in request payloads.
   - Always resolve the user identity from `HttpContext.User`:
     ```csharp
     var userId = int.Parse(User.FindFirst(ClaimTypes.NameIdentifier)?.Value 
         ?? throw new UnauthorizedAccessException());
     ```
2. **Role-Based Guards:**
   - Coach operations: Decorated with `[Authorize(Roles = "Coach")]`.
   - Trainee operations: Decorated with `[Authorize(Roles = "Trainee")]`.
3. **Public Registration Restriction:**
   - The registration endpoint must only register users with the `Trainee` role.
   - Coach accounts cannot be created through public self-registration.
4. **Secret Management:**
   - Production secrets and JWT private keys must never be committed to source code; use environment variables or Secret Manager in production.

---

## 6. Error Handling & HTTP Status Codes

Centralized exception handling is managed via `ExceptionHandlingMiddleware`. Methods should return standardized HTTP responses:

| Status Code | Standard Usage in Muscles_Hub |
|---|---|
| `200 OK` | Successful retrieval (`GET`) or successful state modification (`PUT`). |
| `201 Created` | Successful creation (`POST`) returning resource URI in `Location` header. |
| `204 NoContent` | Successful deletion (`DELETE`) with no body returned. |
| `400 BadRequest` | Validation failure, negative numbers, or invalid state transition (e.g. activating an empty plan). |
| `401 Unauthorized` | Missing, malformed, or expired JWT Bearer token. |
| `403 Forbidden` | Authenticated user lacks the necessary role or ownership of the target resource. |
| `404 NotFound` | Target entity does not exist. |
| `409 Conflict` | Unique constraint violation (e.g. duplicate set number, duplicate day order). |
| `500 InternalServerError` | Centralized fallback for unhandled exceptions (stack traces omitted in production). |

---

## 7. Dependency Injection Standards

- Injected dependencies must be declared as `private readonly` fields in the constructor:
  ```csharp
  public class CoachingPlanService : ICoachingPlanService
  {
      private readonly ApplicationDbContext _context;

      public CoachingPlanService(ApplicationDbContext context)
      {
          _context = context;
      }
  }
  ```
- **Service Lifetimes:**
  - `Scoped`: Application services (`IPlanDayService`, `IWorkoutSessionService`), DbContext, and UserManager.
  - `Singleton`: Stateless utilities or caching wrappers.
  - `Transient`: Lightweight stateless helpers.
