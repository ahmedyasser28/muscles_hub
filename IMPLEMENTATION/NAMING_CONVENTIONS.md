# Muscles_Hub — Naming Conventions Guide

This document establishes the official naming conventions for the **Muscles_Hub** project to guarantee consistency, maintainability, and clean architecture across the entire codebase.

---

## 1. General C# Language Naming Rules

| Code Element | Naming Case | Example | Notes |
|---|---|---|---|
| **Classes / Records / Structs** | `PascalCase` | `CoachingPlan`, `WorkoutSession` | Noun or noun phrases |
| **Interfaces** | `IPascalCase` | `IAuthService`, `IPlanDayService` | Always prefixed with `I` |
| **Methods** | `PascalCase` | `GetPlanByIdAsync()`, `CreateExerciseAsync()` | Async methods must end with `Async` |
| **Properties** | `PascalCase` | `FullName`, `TargetWeightKg`, `Status` | Meaningful, descriptive names |
| **Enums & Enum Values** | `PascalCase` | `PlanStatus.Draft`, `SessionStatus.InProgress` | Singular enum name |
| **Method Parameters** | `camelCase` | `planId`, `traineeId`, `dto` | Descriptive and concise |
| **Local Variables** | `camelCase` | `existingPlan`, `performanceRecords` | Avoid cryptic abbreviations |
| **Private Fields (DI / Backing)** | `_camelCase` | `_context`, `_userManager`, `_configuration` | Prefixed with underscore `_` |
| **Constants** | `PascalCase` or `UPPER_SNAKE` | `DefaultPageSize`, `JWT_POLICY_NAME` | Self-explanatory |

---

## 2. Solution & Architectural Layer Structure

```text
Muscles_Hub/
├── Controllers/              # API Controllers (Suffix: Controller)
├── Data/                     # ApplicationDbContext
│   └── Configurations/       # Fluent API configurations (Suffix: Configuration)
├── Models/                   # Domain entities (Singular nouns)
│   └── Enums/                # Domain enums (Singular nouns)
├── DTOs/                     # Data Transfer Objects organized by domain
│   ├── Auth/
│   ├── Exercises/
│   ├── Plans/
│   ├── PlanDays/
│   ├── PlanExercises/
│   ├── Sessions/
│   ├── Performance/
│   └── Progress/
├── Services/                 # Business logic implementation (Suffix: Service)
│   └── Interfaces/           # Service contracts (Prefix: I, Suffix: Service)
├── Middleware/               # HTTP pipeline middleware (Suffix: Middleware)
└── Validators/               # Fluent / Model validation components
```

---

## 3. Layer-Specific Conventions

### 3.1 Controllers
- **Location:** `Controllers/`
- **Naming:** Must end with `Controller` (e.g. `AuthController`, `PlansController`, `SessionsController`).
- **Base Class:** Inherit from `ControllerBase` and decorate with `[ApiController]`.
- **Routing:** Use `[Route("api/[controller]")]` with lowercasing configured, or explicit RESTful routes (e.g., `[Route("api/plans/{planId:int}/days")]`).

### 3.2 Domain Entities
- **Location:** `Models/`
- **Naming:** Singular nouns in `PascalCase` matching domain concepts:
  - `ApplicationUser`
  - `CoachingPlan`
  - `Exercise`
  - `PlanDay`
  - `PlanExercise`
  - `WorkoutSession`
  - `ExercisePerformance`
- **Enums:** Located in `Models/Enums/`:
  - `PlanStatus` (`Draft`, `Active`, `Completed`, `Cancelled`)
  - `SessionStatus` (`InProgress`, `Completed`)

### 3.3 Data Transfer Objects (DTOs)
- **Location:** `DTOs/{Feature}/`
- **Request DTOs:**
  - Creation: `Create{Entity}Dto` (e.g. `CreateExerciseDto`, `CreateCoachingPlanDto`) or `Add{Entity}Dto` (e.g. `AddPlanExerciseDto`).
  - Update: `Update{Entity}Dto` (e.g. `UpdatePlanDayDto`, `UpdateExercisePerformanceDto`).
  - Auth: `RegisterTraineeDto`, `LoginDto`.
- **Response DTOs:**
  - Single/Item Response: `{Entity}ResponseDto` (e.g. `CoachingPlanResponseDto`, `PlanExerciseResponseDto`).
  - Aggregates/Summaries: `{Feature}SummaryDto`, `{Feature}ProgressDto` (e.g. `ProgressSummaryDto`, `PlanProgressDto`).

### 3.4 Services & Interfaces
- **Location:** `Services/` and `Services/Interfaces/`
- **Interface:** `I{Domain}Service` (e.g. `ICoachingPlanService`, `IWorkoutSessionService`).
- **Implementation:** `{Domain}Service` (e.g. `CoachingPlanService`, `WorkoutSessionService`).
- **Method Signatures:**
  - Retrieval: `Get{Entity}ByIdAsync(...)`, `Get{Entities}Async(...)`
  - Creation: `Create{Entity}Async(...)`, `Add{Child}Async(...)`
  - Mutation: `Update{Entity}Async(...)`, `ActivatePlanAsync(...)`, `CompleteSessionAsync(...)`
  - Deletion: `Delete{Entity}Async(...)`, `Remove{Child}Async(...)`

### 3.5 Database & Entity Framework Core
- **Tables:** Plural PascalCase names (`CoachingPlans`, `Exercises`, `PlanDays`, `PlanExercises`, `WorkoutSessions`, `ExercisePerformances`).
- **Primary Keys:** Always named `Id` (`int`).
- **Foreign Keys:** Named `{ReferencedEntity}Id` (e.g. `CoachId`, `TraineeId`, `CoachingPlanId`, `PlanDayId`, `ExerciseId`).
- **Timestamps:** Suffix with `AtUtc` (e.g. `CreatedAtUtc`, `StartedAtUtc`, `CompletedAtUtc`) and always store UTC values.
- **Weights:** Suffix with unit: `TargetWeightKg`, `ActualWeightKg`.
- **Configurations:** Named `{Entity}Configuration` implementing `IEntityTypeConfiguration<{Entity}>`.

---

## 4. RESTful API Endpoints & HTTP Verbs

All endpoints start with `/api` and use plural lowercase nouns.

| Operation | HTTP Verb | Route Template | Example |
|---|---|---|---|
| List all | `GET` | `/api/{resources}` | `GET /api/exercises` |
| Get by ID | `GET` | `/api/{resources}/{id}` | `GET /api/plans/5` |
| Create | `POST` | `/api/{resources}` | `POST /api/plans` |
| Update | `PUT` | `/api/{resources}/{id}` | `PUT /api/exercises/10` |
| Delete | `DELETE` | `/api/{resources}/{id}` | `DELETE /api/plans/5/days/2` |
| Nested Resource | `GET` / `POST` | `/api/{parent}/{id}/{children}` | `POST /api/plans/5/days` |
| Workflow Action | `POST` | `/api/{resources}/{id}/{action}` | `POST /api/plans/5/activate`, `POST /api/sessions/12/complete` |

---

## 5. Summary Checklist for Code Reviews

- [ ] All async methods return `Task` or `Task<T>` and end with `Async`.
- [ ] No client-supplied `CoachId` or `TraineeId` is trusted when it can be derived from claims.
- [ ] Private fields use `_camelCase`.
- [ ] DTO names strictly follow `Create...Dto`, `Update...Dto`, or `...ResponseDto`.
- [ ] Entity configurations explicitly define foreign keys, composite indexes, and `DeleteBehavior.Restrict`.
