# Muscles_Hub — Complete Project Brief

## 1. Project Overview

**Project Name:** Muscles_Hub

**Project Type:** Personal Coaching and Workout Tracking System

**Backend Technology:** ASP.NET Core Web API

**Programming Language:** C#

**Database:** SQL Server

**ORM:** Entity Framework Core

**Authentication:** ASP.NET Core Identity + JWT Bearer Authentication

**API Documentation:** Swagger / OpenAPI

### Project Goal

Muscles_Hub is a workout management system that allows coaches to create training programs for trainees, organize programs into workout days such as Push Day and Pull Day, prescribe exercises with target sets and repetitions, and track the trainee's actual workout performance over time.

The system must distinguish between:

- The complete coaching program.
- The workout days inside the program.
- The exercises prescribed for each day.
- The actual workout sessions performed by the trainee.
- The actual performance recorded for each set.

### Core Domain Entities

The project has seven custom domain entities:

1. `ApplicationUser`
2. `CoachingPlan`
3. `Exercise`
4. `PlanDay`
5. `PlanExercise`
6. `WorkoutSession`
7. `ExercisePerformance`

ASP.NET Core Identity also creates authentication-related tables. These are infrastructure tables and are not counted among the seven custom domain entities.

---

## 2. Technology Stack

Use the following technologies:

- ASP.NET Core Web API
- C#
- Entity Framework Core
- SQL Server
- ASP.NET Core Identity
- JWT Bearer Authentication
- Role-based authorization
- Swagger / OpenAPI
- Dependency Injection
- DTOs for API requests and responses
- Service layer for business logic
- Fluent API for EF Core configuration
- EF Core migrations
- Automated unit and integration tests

Use a layered architecture with thin controllers and business logic handled by services.

---

## 3. User Roles and Permissions

The system has two roles:

### 3.1 Coach

A Coach can:

- Register or sign in through the appropriate authentication endpoints.
- Create and manage exercises.
- Create coaching plans for trainees.
- Organize plans into workout days.
- Add exercises to each workout day.
- Define target sets, repetitions, and weights.
- Activate or cancel eligible coaching plans.
- Review the performance history of assigned trainees.

A Coach must only manage plans and exercises they are authorized to access.

### 3.2 Trainee

A Trainee can:

- Register through public registration.
- Sign in.
- View their assigned coaching plans.
- View workout days and prescribed exercises.
- Start a workout session for an eligible plan day.
- Record actual repetitions and weights for each set.
- Complete a workout session.
- View their workout history and progress.

A Trainee must only access their own plans, sessions, and performance data.

### 3.3 Authorization Rules

- Public registration must create a Trainee account only.
- Users must not be able to assign themselves the Coach role through registration.
- Coach-only operations must require the Coach role.
- Trainee-only workout operations must require the Trainee role.
- Ownership must be checked on every operation involving a plan, session, or exercise.
- Never trust a user ID supplied by the client when it can be derived from the authenticated user's claims.
- Return appropriate HTTP status codes for unauthorized access and invalid operations.

---

## 4. Domain Entities

### 4.1 ApplicationUser

**Purpose:** Represents a system user who may be a Coach or a Trainee.

Implement it by inheriting from:

`IdentityUser<int>`

Additional properties:

- `Id`: int, primary key, inherited from Identity.
- `FullName`: string, required.
- `CreatedAtUtc`: DateTime, required.

Identity already provides properties such as username, email, password hash, and related authentication fields.

Use `IdentityRole<int>` for roles and configure the EF Core context to use integer keys.

Do not create a separate password field.

### 4.2 CoachingPlan

**Purpose:** Represents the complete workout program assigned by a Coach to a Trainee.

Properties:

- `Id`: int, primary key.
- `Name`: string, required.
- `Description`: string, optional.
- `CoachId`: int, foreign key to `ApplicationUser.Id`.
- `TraineeId`: int, foreign key to `ApplicationUser.Id`.
- `StartDate`: DateOnly, required.
- `EndDate`: DateOnly, required.
- `Status`: PlanStatus, required.
- `CreatedAtUtc`: DateTime, required.

Enum:

`PlanStatus`

- Draft
- Active
- Completed
- Cancelled

Relationships:

- Each plan belongs to exactly one Coach.
- Each plan is assigned to exactly one Trainee.
- One Coach can create many plans.
- One Trainee can receive many plans.
- One plan can contain many PlanDay records.
- One plan can have many WorkoutSession records.

Rules:

- StartDate must be earlier than or equal to EndDate.
- The Coach must be authorized to manage the plan.
- The Trainee must be a valid user with the Trainee role.
- A plan must contain at least one workout day and at least one exercise before activation.
- Plan structure and exercise targets may only be edited while the plan is Draft.
- Do not delete historical data that is referenced by workout sessions.
- Completing or cancelling a plan must follow explicit business rules.

### 4.3 Exercise

**Purpose:** Represents a reusable exercise definition.

Examples:

- Bench Press
- Shoulder Press
- Lat Pulldown
- Seated Row
- Biceps Curl
- Triceps Pushdown

Properties:

- `Id`: int, primary key.
- `Name`: string, required.
- `Description`: string, optional.
- `CreatedByCoachId`: int, foreign key to `ApplicationUser.Id`.
- `CreatedAtUtc`: DateTime, required.

Relationships:

- Each exercise is created by one Coach.
- One Coach can create many exercises.
- One Exercise can be used in many PlanExercise records.

Rules:

- Exercise names must not be empty.
- Only authorized Coaches may create, update, or delete their exercises.
- Do not delete an exercise if it is referenced by historical plan or performance data.
- Consider soft deletion or restricting deletion when an exercise has been used.

Important distinction:

The Exercise entity describes the exercise itself. It does not contain program-specific target sets, repetitions, or weights.

### 4.4 PlanDay

**Purpose:** Represents a named and ordered workout day within a CoachingPlan.

Examples:

- Push Day
- Pull Day
- Legs Day
- Upper Body
- Lower Body
- Day 1
- Day 2

Properties:

- `Id`: int, primary key.
- `CoachingPlanId`: int, foreign key to `CoachingPlan.Id`.
- `Name`: string, required.
- `Order`: int, required.

Relationships:

- Each PlanDay belongs to exactly one CoachingPlan.
- One CoachingPlan can contain many PlanDay records.
- One PlanDay can contain many PlanExercise records.
- One PlanDay can be performed in many WorkoutSession records over time.

Rules:

- Name must not be empty.
- Order must be positive.
- Order must be unique within the same CoachingPlan.
- A PlanDay can only be created, updated, or removed while its plan is Draft.
- Do not delete a PlanDay referenced by workout history.
- A plan must contain at least one PlanDay with at least one PlanExercise before activation.

Database constraint:

Unique index on:

`(CoachingPlanId, Order)`

### 4.5 PlanExercise

**Purpose:** Connects a PlanDay to a reusable Exercise and defines the target prescription for that exercise on that day.

Properties:

- `Id`: int, primary key.
- `PlanDayId`: int, foreign key to `PlanDay.Id`.
- `ExerciseId`: int, foreign key to `Exercise.Id`.
- `Sets`: int, required.
- `TargetReps`: int, required.
- `TargetWeightKg`: decimal(7,2), required.
- `Order`: int, required.

Relationships:

- Each PlanExercise belongs to exactly one PlanDay.
- Each PlanExercise references exactly one Exercise.
- One PlanDay can contain many PlanExercise records.
- One Exercise can be used in many PlanExercise records.
- One PlanExercise can have many ExercisePerformance records across different workout sessions.

Rules:

- Sets must be greater than zero.
- TargetReps must be greater than zero.
- TargetWeightKg must be greater than or equal to zero.
- Order must be positive.
- Order should be unique within a PlanDay.
- The same exercise should initially appear at most once within a single PlanDay.
- The same exercise may appear on different days in the same plan.
- PlanExercise records can only be changed while their owning CoachingPlan is Draft.
- Do not delete PlanExercise records that are required to interpret historical workout performance.

Database constraints:

- Unique index on `(PlanDayId, ExerciseId)`.
- Recommended unique index on `(PlanDayId, Order)`.

Important distinction:

PlanExercise stores the prescribed target for a particular exercise on a particular workout day.

For example, Bench Press may be prescribed as 3 sets of 10 reps at 40 kg on one plan day, but as 4 sets of 8 reps at 50 kg on another day or in another plan.

### 4.6 WorkoutSession

**Purpose:** Represents one actual workout performed by a Trainee for a specific PlanDay.

Properties:

- `Id`: int, primary key.
- `CoachingPlanId`: int, foreign key to `CoachingPlan.Id`.
- `PlanDayId`: int, foreign key to `PlanDay.Id`.
- `TraineeId`: int, foreign key to `ApplicationUser.Id`.
- `StartedAtUtc`: DateTime, required.
- `CompletedAtUtc`: DateTime, optional.
- `Status`: SessionStatus, required.

Enum:

`SessionStatus`

- InProgress
- Completed

Relationships:

- Each session belongs to exactly one CoachingPlan.
- Each session references exactly one PlanDay.
- Each session belongs to exactly one Trainee.
- One CoachingPlan can have many WorkoutSession records.
- One PlanDay can be performed in many WorkoutSession records.
- One Trainee can have many WorkoutSession records.
- One session can contain many ExercisePerformance records.

Rules:

- Only the assigned Trainee can start a session for their plan.
- The CoachingPlan must be Active.
- The PlanDay must belong to the selected CoachingPlan.
- The Trainee must match the plan's assigned Trainee.
- A session must start with status InProgress.
- CompletedAtUtc must remain null while a session is InProgress.
- When completed, CompletedAtUtc must be set.
- A completed session must not be modified.
- Do not allow sessions for plans that are Draft, Cancelled, or otherwise ineligible.
- Decide and document whether multiple simultaneous InProgress sessions are allowed.

Important database integrity rule:

The service layer must verify that:

`WorkoutSession.PlanDayId` belongs to `WorkoutSession.CoachingPlanId`.

Having foreign keys to CoachingPlan and PlanDay independently does not automatically guarantee that the selected day belongs to the selected plan.

### 4.7 ExercisePerformance

**Purpose:** Records the actual performance for one set of one prescribed exercise during a workout session.

Properties:

- `Id`: int, primary key.
- `WorkoutSessionId`: int, foreign key to `WorkoutSession.Id`.
- `PlanExerciseId`: int, foreign key to `PlanExercise.Id`.
- `SetNumber`: int, required.
- `ActualReps`: int, required.
- `ActualWeightKg`: decimal(7,2), required.

Relationships:

- Each ExercisePerformance belongs to exactly one WorkoutSession.
- Each ExercisePerformance references exactly one PlanExercise.
- One WorkoutSession can contain many ExercisePerformance records.
- One PlanExercise can be referenced by many ExercisePerformance records across sessions.

Rules:

- SetNumber must be greater than zero.
- ActualReps must be greater than or equal to zero.
- ActualWeightKg must be greater than or equal to zero.
- SetNumber must be within the prescribed number of sets.
- SetNumber must be unique for the same WorkoutSession and PlanExercise.
- Only the owner of the session may record their performance.
- Performance records cannot be changed after the session is completed.
- The referenced PlanExercise must belong to the same PlanDay selected by the WorkoutSession.
- The session's PlanDay must belong to the session's CoachingPlan.

Database constraint:

Unique index on:

`(WorkoutSessionId, PlanExerciseId, SetNumber)`

Important:

ExercisePerformance represents one set, not an entire exercise or workout session.

---

## 5. Relationships and Cardinality

Use these relationships in the database:

| Parent Entity | Child Entity | Relationship | Foreign Key |
|---|---|---|---|
| ApplicationUser as Coach | CoachingPlan | One-to-many | CoachId |
| ApplicationUser as Trainee | CoachingPlan | One-to-many | TraineeId |
| ApplicationUser as Coach | Exercise | One-to-many | CreatedByCoachId |
| CoachingPlan | PlanDay | One-to-many | CoachingPlanId |
| PlanDay | PlanExercise | One-to-many | PlanDayId |
| Exercise | PlanExercise | One-to-many | ExerciseId |
| CoachingPlan | WorkoutSession | One-to-many | CoachingPlanId |
| PlanDay | WorkoutSession | One-to-many | PlanDayId |
| ApplicationUser as Trainee | WorkoutSession | One-to-many | TraineeId |
| WorkoutSession | ExercisePerformance | One-to-many | WorkoutSessionId |
| PlanExercise | ExercisePerformance | One-to-many | PlanExerciseId |

### Cardinality Explanation

- One Coach can create many CoachingPlans.
- One Trainee can receive many CoachingPlans.
- One Coach can create many Exercises.
- One CoachingPlan can contain many PlanDays.
- One PlanDay can contain many PlanExercises.
- One Exercise can be reused in many PlanExercises.
- One CoachingPlan can have many WorkoutSessions.
- One PlanDay can be performed in many WorkoutSessions over time.
- One Trainee can have many WorkoutSessions.
- One WorkoutSession can contain many ExercisePerformance records.
- One PlanExercise can be referenced by many ExercisePerformance records across sessions.

### Why PlanDay Is Necessary

Without PlanDay, the system can store a list of exercises in a plan but cannot explicitly identify which exercises belong to Push Day, Pull Day, or Legs Day.

PlanDay organizes the program into named workout days.

PlanExercise then defines the target prescription for each exercise on a specific day.

WorkoutSession references the day performed so that the same Push Day or Pull Day can be repeated across multiple dates while preserving separate performance histories.

---

## 6. Domain-Only ERD (Mermaid)

Use this diagram in Markdown or a Mermaid-compatible editor. Identity framework tables are excluded.

```mermaid
erDiagram
    APPLICATION_USER {
        int Id PK
        string FullName
        string Email
        datetime CreatedAtUtc
    }

    COACHING_PLAN {
        int Id PK
        string Name
        string Description
        int CoachId FK
        int TraineeId FK
        date StartDate
        date EndDate
        string Status
        datetime CreatedAtUtc
    }

    EXERCISE {
        int Id PK
        string Name
        string Description
        int CreatedByCoachId FK
        datetime CreatedAtUtc
    }

    PLAN_DAY {
        int Id PK
        int CoachingPlanId FK
        string Name
        int Order
    }

    PLAN_EXERCISE {
        int Id PK
        int PlanDayId FK
        int ExerciseId FK
        int Sets
        int TargetReps
        decimal TargetWeightKg
        int Order
    }

    WORKOUT_SESSION {
        int Id PK
        int CoachingPlanId FK
        int PlanDayId FK
        int TraineeId FK
        datetime StartedAtUtc
        datetime CompletedAtUtc
        string Status
    }

    EXERCISE_PERFORMANCE {
        int Id PK
        int WorkoutSessionId FK
        int PlanExerciseId FK
        int SetNumber
        int ActualReps
        decimal ActualWeightKg
    }

    APPLICATION_USER ||--o{ COACHING_PLAN : coaches
    APPLICATION_USER ||--o{ COACHING_PLAN : assigned_to
    APPLICATION_USER ||--o{ EXERCISE : creates

    COACHING_PLAN ||--o{ PLAN_DAY : contains
    PLAN_DAY ||--o{ PLAN_EXERCISE : includes
    EXERCISE ||--o{ PLAN_EXERCISE : references

    COACHING_PLAN ||--o{ WORKOUT_SESSION : has
    PLAN_DAY ||--o{ WORKOUT_SESSION : performed_as
    APPLICATION_USER ||--o{ WORKOUT_SESSION : performs

    WORKOUT_SESSION ||--o{ EXERCISE_PERFORMANCE : records
    PLAN_EXERCISE ||--o{ EXERCISE_PERFORMANCE : tracks
```

### Mermaid Cardinality Notation

- `||` means exactly one.
- `o|` means zero or one.
- `o{` means zero or many.
- `|{` means one or many.

The ERD represents the main relationships. Additional business rules, such as verifying that a PlanDay belongs to a particular CoachingPlan, must be enforced by the application and, where practical, database constraints.

---

## 7. Example: Push/Pull Training Program

A Coach creates a program named `Push Pull Program` for a Trainee.

### CoachingPlan

| Field | Value |
|---|---|
| Id | 5 |
| Name | Push Pull Program |
| CoachId | 10 |
| TraineeId | 25 |
| Status | Active |

### PlanDay

| Id | CoachingPlanId | Name | Order |
|---|---:|---|---:|
| 11 | 5 | Push Day | 1 |
| 12 | 5 | Pull Day | 2 |

### PlanExercise

| Id | PlanDayId | Exercise | Sets | Target Reps | Target Weight |
|---|---:|---|---:|---:|---:|
| 1 | 11 | Bench Press | 3 | 10 | 40 kg |
| 2 | 11 | Shoulder Press | 3 | 10 | 15 kg |
| 3 | 11 | Triceps Pushdown | 3 | 12 | 20 kg |
| 4 | 12 | Lat Pulldown | 3 | 10 | 35 kg |
| 5 | 12 | Seated Row | 3 | 12 | 30 kg |
| 6 | 12 | Biceps Curl | 3 | 12 | 10 kg |

The Exercise column above is illustrative. In the database, each PlanExercise references an Exercise record using ExerciseId.

### WorkoutSession

| Id | CoachingPlanId | PlanDayId | TraineeId | Date | Status |
|---|---:|---:|---:|---|---|
| 100 | 5 | 11 | 25 | Monday | Completed |
| 101 | 5 | 12 | 25 | Tuesday | Completed |
| 102 | 5 | 11 | 25 | Thursday | Completed |
| 103 | 5 | 12 | 25 | Friday | InProgress |

The same PlanDay can be performed multiple times. Each execution has a separate WorkoutSession.

### ExercisePerformance

For Session 100, the trainee performs Bench Press:

| WorkoutSessionId | PlanExerciseId | SetNumber | ActualReps | ActualWeightKg |
|---:|---:|---:|---:|---:|
| 100 | 1 | 1 | 10 | 40 |
| 100 | 1 | 2 | 10 | 40 |
| 100 | 1 | 3 | 8 | 40 |

The target was 3 sets of 10 reps at 40 kg. The trainee completed 10, 10, and 8 reps.

The system stores the actual results rather than replacing the prescribed target values.

---

## 8. Business Rules and Status Transitions

### CoachingPlan Status

Allowed statuses:

- Draft
- Active
- Completed
- Cancelled

Recommended transitions:

- Draft → Active: only after validation and at least one PlanDay containing at least one PlanExercise.
- Active → Completed: when the program reaches its defined completion condition.
- Draft → Cancelled: if the Coach cancels a plan before activation.
- Active → Cancelled: only if the cancellation policy permits it.

Do not allow arbitrary status changes from client input.

### WorkoutSession Status

Allowed statuses:

- InProgress
- Completed

Transitions:

- InProgress → Completed
- No changes after Completed.

When completing a session:

- Validate all required sets according to the selected completion policy.
- Set CompletedAtUtc.
- Change Status to Completed.
- Reject subsequent performance modifications.

### Plan Editing

- Plan details, PlanDays, and PlanExercises can be edited while the plan is Draft.
- After activation, preserve the prescribed structure for historical accuracy.
- Do not delete entities referenced by completed sessions or performance records.
- If future plan editing is required, consider plan versioning instead of changing historical prescriptions.

### Data Integrity

- Every WorkoutSession must reference a PlanDay belonging to its CoachingPlan.
- Every ExercisePerformance must reference a PlanExercise belonging to the session's PlanDay.
- The session Trainee must match the Trainee assigned to the CoachingPlan.
- The Exercise referenced by a PlanExercise must exist.
- Set numbers must be unique within the same session and plan exercise.
- All weight and repetition values must satisfy validation rules.

### Restrictive Delete Behavior

Use restrictive delete behavior for relationships that participate in workout history.

Avoid cascading deletes that could erase completed sessions or performance records when a plan, day, or exercise is deleted.

---

## 9. API Endpoints

Use the `/api` prefix and RESTful naming.

### 9.1 Authentication

- `POST /api/auth/register` — register a Trainee.
- `POST /api/auth/login` — authenticate and return a JWT.

### 9.2 Exercises

- `GET /api/exercises` — list accessible exercises.
- `GET /api/exercises/{id}` — get exercise details.
- `POST /api/exercises` — create an exercise as a Coach.
- `PUT /api/exercises/{id}` — update an authorized exercise.
- `DELETE /api/exercises/{id}` — delete only if permitted by history and reference rules.

### 9.3 Coaching Plans

- `GET /api/plans` — list plans accessible to the authenticated user.
- `GET /api/plans/{id}` — retrieve plan details.
- `POST /api/plans` — create a Draft plan.
- `PUT /api/plans/{id}` — update eligible plan details.
- `POST /api/plans/{id}/activate` — activate a valid Draft plan.
- `POST /api/plans/{id}/cancel` — cancel an eligible plan.

### 9.4 Plan Days

- `GET /api/plans/{id}/days` — list workout days for a plan.
- `POST /api/plans/{id}/days` — create a workout day in a Draft plan.
- `GET /api/plans/{id}/days/{dayId}` — retrieve day details.
- `PUT /api/plans/{id}/days/{dayId}` — update a workout day in a Draft plan.
- `DELETE /api/plans/{id}/days/{dayId}` — delete an eligible day without damaging history.

### 9.5 Plan Exercises

- `GET /api/plans/{id}/days/{dayId}/exercises` — list exercises for a day.
- `POST /api/plans/{id}/days/{dayId}/exercises` — add an exercise to a day.
- `PUT /api/plans/{id}/days/{dayId}/exercises/{planExerciseId}` — update prescribed targets.
- `DELETE /api/plans/{id}/days/{dayId}/exercises/{planExerciseId}` — remove an eligible plan exercise.

### 9.6 Workout Sessions

- `POST /api/plans/{planId}/days/{dayId}/sessions` — start a session for a specific day.
- `GET /api/sessions` — list sessions accessible to the authenticated user.
- `GET /api/sessions/{id}` — retrieve session details.
- `POST /api/sessions/{id}/complete` — complete a session.

The server must validate that the selected day belongs to the specified plan and that the authenticated Trainee is assigned to that plan.

### 9.7 Exercise Performance

- `POST /api/sessions/{id}/performances` — record actual performance for a set.
- `PUT /api/sessions/{id}/performances/{performanceId}` — update a set before session completion.
- `GET /api/sessions/{id}/performances` — retrieve performance records for a session.

The server must verify that the PlanExercise belongs to the same PlanDay selected by the session.

### 9.8 Progress

- `GET /api/progress/summary` — return a progress summary for the authenticated Trainee.
- `GET /api/progress/plans/{planId}` — return progress for a particular plan.
- Additional progress endpoints may report exercise history, weight changes, completed sessions, and target achievement.

Every endpoint must perform appropriate authorization and ownership checks.

---

## 10. DTOs

Do not expose EF Core entity objects directly as API contracts.

Create request and response DTOs.

Recommended DTOs:

### Authentication

- `RegisterTraineeDto`
- `LoginDto`
- `AuthResponseDto`

### Exercises

- `CreateExerciseDto`
- `UpdateExerciseDto`
- `ExerciseResponseDto`

### Coaching Plans

- `CreateCoachingPlanDto`
- `UpdateCoachingPlanDto`
- `CoachingPlanResponseDto`

### Plan Days

- `CreatePlanDayDto`
- `UpdatePlanDayDto`
- `PlanDayResponseDto`

### Plan Exercises

- `AddPlanExerciseDto`
- `UpdatePlanExerciseDto`
- `PlanExerciseResponseDto`

### Workout Sessions

- `StartWorkoutSessionDto`
- `WorkoutSessionResponseDto`
- `CompleteWorkoutSessionDto`

### Exercise Performance

- `RecordExercisePerformanceDto`
- `UpdateExercisePerformanceDto`
- `ExercisePerformanceResponseDto`

### Progress

- `ProgressSummaryDto`
- `PlanProgressDto`
- `ExerciseProgressDto`

Use validation attributes or a validation library for request validation.

Do not accept CoachId or TraineeId from the client when those values can be derived or validated securely from the authenticated identity and authorized resources.

### Example Performance Request

```json
{
  "planExerciseId": 1,
  "setNumber": 1,
  "actualReps": 10,
  "actualWeightKg": 40
}
```

This request should be validated against the selected session's PlanDay before it is saved.

---

## 11. Validation and Error Handling

Use consistent validation and error responses.

Recommended status codes:

- `200 OK` — successful retrieval or update.
- `201 Created` — resource created.
- `204 No Content` — successful deletion when appropriate.
- `400 Bad Request` — invalid input or business rule violation.
- `401 Unauthorized` — missing or invalid authentication.
- `403 Forbidden` — authenticated user lacks permission.
- `404 Not Found` — resource does not exist or is not accessible, according to the security policy.
- `409 Conflict` — conflicting state transition or duplicate unique record.
- `500 Internal Server Error` — unexpected server error.

Validate at least:

- Required names and fields.
- Date ranges.
- Plan status transitions.
- Ownership and role authorization.
- PlanDay membership in the selected CoachingPlan.
- PlanExercise membership in the selected PlanDay.
- Positive Sets, TargetReps, SetNumber, and Order.
- Non-negative target and actual weights.
- Non-negative actual repetitions.
- Unique set numbers.
- Allowed session state transitions.
- No changes to completed sessions.
- No invalid deletion of historical records.

Do not return raw exception details or stack traces in production responses.

Use structured logging and centralized exception handling.

---

## 12. Suggested Project Structure

Use a maintainable structure such as:

```text
Muscles_Hub/
├── Controllers/
│   ├── AuthController.cs
│   ├── ExercisesController.cs
│   ├── PlansController.cs
│   ├── PlanDaysController.cs
│   ├── SessionsController.cs
│   └── ProgressController.cs
│
├── Data/
│   ├── ApplicationDbContext.cs
│   └── Configurations/
│       ├── CoachingPlanConfiguration.cs
│       ├── ExerciseConfiguration.cs
│       ├── PlanDayConfiguration.cs
│       ├── PlanExerciseConfiguration.cs
│       ├── WorkoutSessionConfiguration.cs
│       └── ExercisePerformanceConfiguration.cs
│
├── Models/
│   ├── ApplicationUser.cs
│   ├── CoachingPlan.cs
│   ├── Exercise.cs
│   ├── PlanDay.cs
│   ├── PlanExercise.cs
│   ├── WorkoutSession.cs
│   ├── ExercisePerformance.cs
│   └── Enums/
│       ├── PlanStatus.cs
│       └── SessionStatus.cs
│
├── DTOs/
│   ├── Auth/
│   ├── Exercises/
│   ├── Plans/
│   ├── PlanDays/
│   ├── Sessions/
│   ├── Performance/
│   └── Progress/
│
├── Services/
│   ├── Interfaces/
│   ├── AuthService.cs
│   ├── ExerciseService.cs
│   ├── CoachingPlanService.cs
│   ├── PlanDayService.cs
│   ├── WorkoutSessionService.cs
│   └── ProgressService.cs
│
├── Validators/
├── Middleware/
├── Migrations/
├── Program.cs
└── appsettings.json
```

Adapt the structure if the team chooses a multi-project Clean Architecture solution, but avoid unnecessary complexity.

Keep secrets out of source control. Use user secrets or environment variables for development and deployment secrets.

---

## 13. EF Core and Database Requirements

- Use `IdentityDbContext<ApplicationUser, IdentityRole<int>, int>`.
- Configure all relationships explicitly.
- Use integer keys for all custom entities and user references.
- Configure `TargetWeightKg` and `ActualWeightKg` as `decimal(7,2)`.
- Configure date properties and UTC timestamps consistently.
- Create unique indexes for the constraints listed in the entity definitions.
- Configure restrictive delete behavior for historical relationships.
- Generate and apply EF Core migrations.
- Seed the Coach and Trainee roles.
- Do not hard-code production passwords or JWT secrets.
- Use a consistent naming convention for tables and columns.

Consider composite database constraints where practical to strengthen the rule that sessions, days, and plan exercises belong to the same plan structure. Enforce all cross-entity business invariants in the service layer even if composite constraints are added.

---

## 14. Security Requirements

- Configure JWT Bearer authentication.
- Use role-based authorization policies.
- Derive the authenticated user ID from JWT claims.
- Validate ownership in service methods.
- Never allow public users to register as Coaches.
- Do not expose password hashes or sensitive Identity fields.
- Validate all request data.
- Protect against insecure direct object reference vulnerabilities.
- Avoid returning data belonging to other Trainees.
- Use HTTPS in production.
- Store secrets securely.
- Log security-relevant events without exposing passwords, tokens, or other secrets.

---

## 15. Testing Requirements

Write unit and integration tests.

### Authentication Tests

- A new public registration creates a Trainee.
- Registration cannot grant the Coach role.
- Valid login returns a valid token.
- Invalid credentials are rejected.

### Coaching Plan Tests

- An authorized Coach can create a plan.
- A Coach cannot edit another Coach's plan.
- Invalid date ranges are rejected.
- A plan cannot be activated without a valid day and at least one exercise.
- Invalid status transitions are rejected.

### Plan Day Tests

- A Draft plan can contain Push Day and Pull Day.
- Day order is unique within a plan.
- A day cannot be added to an unauthorized plan.
- A day belonging to one plan cannot be used as a day for another plan.
- Historical days cannot be deleted if that would damage workout history.

### Plan Exercise Tests

- An exercise can be added to a valid plan day.
- Invalid sets, reps, weights, or order are rejected.
- The same exercise cannot be duplicated within one day if the unique constraint is enabled.
- The same exercise may be used on a different day.
- Plan exercises cannot be changed after plan activation.

### Workout Session Tests

- A Trainee can start a session for an eligible day in their Active plan.
- A Trainee cannot start a session for another Trainee's plan.
- A session cannot reference a PlanDay belonging to a different CoachingPlan.
- A session cannot start for an inactive plan.
- A completed session cannot be modified.

### Exercise Performance Tests

- A valid set can be recorded.
- Duplicate set numbers are rejected.
- Negative repetitions and weights are rejected.
- A performance record cannot reference a PlanExercise from a different day than the session.
- A performance record cannot be modified after session completion.

### Progress Tests

- The summary contains only the authenticated Trainee's data.
- Progress is calculated from actual performance records.
- Repeated sessions are treated as separate historical events.

---

## 16. Acceptance Criteria

The project is ready for its initial release when:

1. The API builds and runs successfully.
2. SQL Server connectivity is configured.
3. EF Core migrations create the required tables.
4. Identity and JWT authentication work.
5. Coach and Trainee roles are seeded and enforced.
6. A Coach can create and manage exercises.
7. A Coach can create a CoachingPlan.
8. A Coach can organize the plan into Push Day, Pull Day, or other named days.
9. A Coach can assign exercises and target values to each day.
10. A valid plan can be activated.
11. A Trainee can view their plan and its workout days.
12. A Trainee can start a session for a particular day.
13. A Trainee can record actual performance for each set.
14. A Trainee can complete a session.
15. Completed sessions preserve their performance history.
16. A Trainee can retrieve progress and workout history.
17. Cross-plan and cross-day reference validation is implemented.
18. Swagger documents the API endpoints and DTOs.
19. Automated tests cover key business rules and authorization.
20. No known authorization bypass allows users to access other users' private workout data.

---

## 17. Out of Scope

Do not implement these features unless separately approved:

- Payments and subscriptions.
- Nutrition plans or meal tracking.
- In-app chat.
- Push notifications.
- AI workout generation.
- Appointment scheduling.
- Gym membership management.
- Social networking.
- Mobile frontend.
- Wearables integration.
- Equipment inventory.
- Public workout sharing.

Keep the initial implementation focused on coaching plans, workout days, exercises, workout sessions, and progress tracking.

---

## 18. Recommended Implementation Order

1. Create the ASP.NET Core Web API project.
2. Configure SQL Server and EF Core.
3. Implement ApplicationUser and Identity.
4. Configure JWT authentication and roles.
5. Implement the seven domain entities.
6. Configure entity relationships and database constraints.
7. Create and apply the first EF Core migration.
8. Implement authentication DTOs and endpoints.
9. Implement exercise management.
10. Implement CoachingPlan management.
11. Implement PlanDay management.
12. Implement PlanExercise management.
13. Implement plan activation and cancellation rules.
14. Implement WorkoutSession management.
15. Implement ExercisePerformance recording.
16. Implement session completion.
17. Implement progress endpoints.
18. Add authorization and validation tests.
19. Configure Swagger.
20. Review security, logging, database constraints, and error handling.

---

## 19. Instructions for the Code Agent

Implement the backend described in this document.

Requirements:

- Use ASP.NET Core Web API and C#.
- Use SQL Server and EF Core.
- Use ASP.NET Core Identity with integer keys.
- Use JWT Bearer authentication.
- Implement the seven custom domain entities.
- Implement PlanDay as a first-class entity.
- Ensure WorkoutSession references both CoachingPlan and PlanDay.
- Ensure PlanExercise references PlanDay and Exercise.
- Enforce that a session's PlanDay belongs to its CoachingPlan.
- Enforce that an ExercisePerformance references a PlanExercise belonging to the session's PlanDay.
- Use DTOs and a service layer.
- Keep controllers thin.
- Implement role-based authorization and ownership checks.
- Configure unique indexes and restrictive deletion behavior.
- Implement EF Core migrations.
- Add automated tests for business rules and security.
- Document the API using Swagger.
- Do not add unrelated features.
- Do not silently change the domain model.
- If a requirement is ambiguous, document the assumption and ask for clarification instead of implementing a risky behavior.

---

## 20. Instructions for the Presentation Agent

Create a clear, professional presentation for Muscles_Hub.

The presentation should explain:

1. Project title and overview.
2. Problem statement.
3. Project objectives.
4. Target users: Coach and Trainee.
5. Technology stack.
6. System architecture.
7. Core domain entities.
8. Updated ERD with seven custom domain entities.
9. The purpose of PlanDay and how Push/Pull splits work.
10. The difference between Exercise, PlanExercise, WorkoutSession, and ExercisePerformance.
11. Authentication and authorization.
12. Main API endpoint groups.
13. Example Push/Pull training program.
14. How actual workout performance is recorded.
15. Progress tracking.
16. Validation and data integrity.
17. Testing strategy.
18. Scope limitations.
19. Future improvements.
20. Conclusion.

Presentation requirements:

- Use consistent terminology.
- Use the ERD from this document.
- Clearly distinguish prescribed targets from actual performance.
- Explain how a PlanDay can be performed in multiple WorkoutSessions.
- Explain that each ExercisePerformance represents one set.
- Do not include Identity framework tables in the seven-entity domain-only ERD.
- Do not claim that unimplemented features already exist.
- Keep slides readable and use diagrams where they clarify relationships.

---

## 21. Decisions to Confirm

Before finalizing implementation, confirm these policy decisions:

1. Can a Trainee have more than one Active CoachingPlan at a time?
2. Can a Coach change a plan after activation, or should changes require a new version?
3. Can a Trainee have more than one InProgress WorkoutSession at a time?
4. What exact conditions make a CoachingPlan Completed?
5. Must every prescribed set have a performance record before a session can be completed, or can a Trainee skip sets?
6. Can an exercise be repeated within the same PlanDay? The initial design prohibits duplicates within a day.
7. Should workout days use names only, or should the model also support scheduled weekdays?
8. Should the system support multiple Trainees sharing the same reusable program template in the future?
9. What should happen to an InProgress session if its plan is cancelled?

Use safe defaults and document assumptions until these decisions are approved.

---

## 22. Final Domain Model Summary

The seven custom domain entities are:

- **ApplicationUser:** system user and identity reference.
- **CoachingPlan:** the overall training program assigned by a Coach to a Trainee.
- **Exercise:** reusable definition of a workout exercise.
- **PlanDay:** named workout day within a program, such as Push Day or Pull Day.
- **PlanExercise:** exercise prescription for a specific day, including sets, repetitions, and target weight.
- **WorkoutSession:** one actual execution of a particular day by a Trainee.
- **ExercisePerformance:** actual repetitions and weight recorded for one set during a session.

The essential relationship chain is:

`CoachingPlan → PlanDay → PlanExercise → Exercise`

Workout history follows:

`CoachingPlan + PlanDay → WorkoutSession → ExercisePerformance`

The model must preserve the distinction between the program's prescribed targets and the Trainee's actual results. It must also preserve workout history and prevent invalid references across plans and days.

**End of Project Brief.**