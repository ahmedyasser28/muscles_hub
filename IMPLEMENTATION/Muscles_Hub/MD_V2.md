# Muscles_Hub — Project Context for AI Assistants

**Last reviewed:** 2026-10-28  
**Repository/workspace:** `D:\TOT_INTERN\Muscles_Hub\IMPLEMENTATION\Muscles_Hub`  
**Purpose:** Give a future chatbot an accurate working summary of the current backend, its API, domain rules, current verification status, known audit findings, and safety expectations.

> Treat source code and current tests as authoritative. This document is a snapshot and can become stale. Before making changes, inspect the current implementation, Git status, relevant tests, EF configurations, and migration history. Do not infer runtime behavior from this document alone.

## Instructions for a future assistant

- The user has been developing this application incrementally and expects explanations grounded in the actual repository.
- For future implementation work, inspect the relevant code and local instructions first. Make scoped changes, preserve user work, and report exact files and actual build/test results.
- Do not apply an EF Core migration to a database unless the user explicitly authorizes that database update. Creating migration source files and applying them are separate actions.
- Never reset, drop, recreate, or clear the user's database. Preserve workout sessions, performance records, and historical prescriptions.
- Use only an isolated test database for tests that write data. The API was not running during the read-only audit, and the configured local SQL Server database was not approved as a disposable test database.
- Do not claim an endpoint or business behavior passed because source code or an in-memory unit test suggests it should pass. Clearly label static findings versus observed runtime results.
- Do not expose secrets, tokens, passwords, or complete connection strings in chat or generated documentation.
- The most recent task was a read-only API audit. No code fixes were authorized as part of that audit.

## Project shape and technology

- ASP.NET Core Web API targeting **.NET 10** with nullable reference types.
- Entity Framework Core with **SQL Server** provider.
- ASP.NET Core Identity uses integer user IDs (`ApplicationUser : IdentityUser<int>`).
- JWT Bearer authentication and role-based authorization.
- Controllers are under `Muscles_Hub/Controllers`; domain services under `Muscles_Hub/Services`; EF configuration classes under `Muscles_Hub/Data/Configurations`; entities under `Muscles_Hub/Models`; request/response DTOs under `Muscles_Hub/DTOs`.
- Solution: `Muscles_Hub.slnx`.
- Existing test project: `Muscles_Hub.Tests`, using xUnit and EF Core InMemory. Existing test files are `SessionReportTests.cs` and `PlanOverloadRecommendationTests.cs`.
- The configured provider is SQL Server. Do not copy connection string values into user-visible outputs. The project contains app settings; inspect them privately only when needed.
- `Program.cs` configures the database, Identity, JWT, authorization policies, services, middleware, controllers, and optional bootstrap-admin seeding. Starting the app may seed roles and, when enabled, create the bootstrap administrator; consider startup side effects before launching it against a database.

## Domain model

```text
ApplicationUser (Identity user; roles include Admin, Coach, Trainee)
  ├── Coach -> CoachingPlan (CoachId)
  ├── Trainee -> CoachingPlan (TraineeId)
  ├── Coach -> Exercise (CreatedByCoachId)
  └── Trainee -> WorkoutSession

CoachingPlan
  ├── PlanDay (frequency via SessionsPerWeek)
  │    └── PlanExercise (Exercise + order)
  │         └── PlanExerciseSet (per-set prescription)
  │              └── ExercisePerformance (actual result for a specific set)
  └── WorkoutSession
       └── ExercisePerformance
```

Important entity fields and semantics:

- `CoachingPlan`: coach, trainee, start/end dates, name/description, and `PlanStatus` (`Draft`, `Active`, `Completed`, `Cancelled`).
- `PlanDay`: belongs to a plan, has name/order and `SessionsPerWeek`. This frequency is per workout day, not a single weekly count for the whole plan.
- `PlanExercise`: links a day to an exercise and defines display/order within that day.
- `PlanExerciseSet`: an individual prescription with `SetNumber`, `TargetMinReps`, `TargetMaxReps`, and `TargetWeightKg`. Different sets of the same exercise may have different targets. Zero target weight is allowed for bodyweight/no-external-load prescriptions.
- `WorkoutSession`: relates a trainee, plan, and plan day; has `StartedAtUtc`, optional `CompletedAtUtc`, and `SessionStatus` (`InProgress`, `Completed`).
- `ExercisePerformance`: actual reps and actual weight for a particular `PlanExerciseSetId` within a session. A zero actual weight is valid for bodyweight/no-load exercise recording.

### Data integrity and EF configuration

Configurations live in `Muscles_Hub/Data/Configurations`. The audited model defines restrictive deletion behavior on core plan/session/performance relationships to protect history. Relevant constraints include:

- Plan days have unique order within a coaching plan; `SessionsPerWeek` must be positive.
- Plan exercises have unique exercise and order within a day.
- Plan exercise sets have unique `SetNumber` within an exercise prescription and nonnegative target weight/range checks.
- A performance is unique per `(WorkoutSessionId, PlanExerciseSetId)` and references its session and prescribed set.
- Core relationships use `DeleteBehavior.Restrict`; deletions can fail when dependent records exist unless service behavior deliberately handles them.

Always inspect the current configuration and migration before reasoning about actual SQL behavior. In-memory EF tests do not reproduce every SQL Server constraint behavior.

## Authentication, roles, and access policies

Roles used by the application: **Admin**, **Coach**, and **Trainee**.

- Public registration is intended to create trainees only; coach promotion is an administrator operation.
- Login returns an auth response with a JWT. Authenticated services generally derive user ID and role from claims rather than trusting submitted identity fields.
- JWT validation is configured for issuer, audience, token lifetime, and signing key.
- Authorization policies in `Program.cs` include `RequireAdmin`, `RequireCoach`, `RequireTrainee`, `RequireCoachOrAdmin`, `RequireTraineeOrAdmin`, and `RequireCoachOrTrainee`.
- `RequireCoachOrTrainee` excludes Admin. Session and plan-progress APIs use that policy where listed below; whether Admin should have read access is a product decision, not an assumed defect.
- Service-level ownership checks remain important even where a route has a role policy. Test both role and resource ownership in an isolated HTTP environment.
- Admin bootstrap is controlled by configuration in `Program.cs`. It creates roles before the administrator flow, and the audited logic avoids silently promoting an existing non-admin account. Bootstrap credentials should be removed/disabled after provisioning according to deployment configuration practice.

## API endpoint inventory

Routes and role requirements below reflect the source inspected on 2026-10-28. Authorization denotes the declared policy, not verified runtime behavior.

### Authentication — `AuthController`

| Method | Route | Access |
|---|---|---|
| POST | `/api/auth/register` | Anonymous; trainee registration |
| POST | `/api/auth/login` | Anonymous |

### Administration — `AdminController`

Controller requires `RequireAdmin`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/admin/users` | List trainee accounts |
| GET | `/api/admin/users/coaches` | List coaches |
| POST | `/api/admin/users/{userId}/make-coach` | Promote a user to Coach |
| DELETE | `/api/admin/users/{userId}` | Delete an account subject to service/data constraints |

### Exercises — `ExercisesController`

Controller requires `RequireCoach`.

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/exercises` | List coach-visible exercises |
| GET | `/api/exercises/{id}` | Get exercise |
| POST | `/api/exercises` | Create exercise |
| PUT | `/api/exercises/{id}` | Update exercise |
| DELETE | `/api/exercises/{id}` | Delete exercise, subject to relationship constraints |

### Coaching plans — `PlansController`

| Method | Route | Access |
|---|---|---|
| GET | `/api/plans` | Coach or trainee |
| GET | `/api/plans/{id}` | Coach or trainee |
| POST | `/api/plans` | Coach |
| PUT | `/api/plans/{id}` | Coach |
| POST | `/api/plans/{id}/activate` | Coach |
| POST | `/api/plans/{id}/cancel` | Coach |

### Plan days and prescribed exercises — `PlanDaysController`

| Method | Route | Access |
|---|---|---|
| GET | `/api/plans/{planId}/days` | Coach or trainee |
| POST | `/api/plans/{planId}/days` | Coach |
| GET | `/api/plans/{planId}/days/{dayId}` | Coach or trainee |
| PUT | `/api/plans/{planId}/days/{dayId}` | Coach |
| DELETE | `/api/plans/{planId}/days/{dayId}` | Coach |
| GET | `/api/plans/{planId}/days/{dayId}/exercises` | Coach or trainee |
| POST | `/api/plans/{planId}/days/{dayId}/exercises` | Coach |
| PUT | `/api/plans/{planId}/days/{dayId}/exercises/{planExerciseId}` | Coach |
| DELETE | `/api/plans/{planId}/days/{dayId}/exercises/{planExerciseId}` | Coach |

When adding a plan exercise, send its per-set prescription collection as part of the request DTO. Each set has its own set number, target rep range, and target weight. Check `AddPlanExerciseDto` and `PlanExerciseSetDto` for the exact current JSON shape before constructing a request.

### Sessions and actual performance — `SessionsController`

| Method | Route | Access |
|---|---|---|
| POST | `/api/plans/{planId}/days/{dayId}/sessions` | Trainee |
| GET | `/api/sessions` | Coach or trainee |
| GET | `/api/sessions/{id}` | Coach or trainee |
| GET | `/api/sessions/{id}/report` | Coach or trainee |
| POST | `/api/sessions/{id}/complete` | Trainee |
| POST | `/api/sessions/{id}/performances` | Trainee |
| PUT | `/api/sessions/{id}/performances/{performanceId}` | Trainee |
| GET | `/api/sessions/{id}/performances` | Coach or trainee |

The performance submission associates actual results with prescribed sets through `PlanExerciseSetId`; it does not submit target values as actuals. A session containing multiple exercises can submit performance records for multiple plan-set IDs. Inspect `RecordExercisePerformanceDto` and service validation for the exact request wrapper and behavior.

### Progress — `ProgressController`

| Method | Route | Access |
|---|---|---|
| GET | `/api/progress/summary` | Trainee |
| GET | `/api/progress/plans/{planId}` | Coach or trainee |
| GET | `/api/progress/plans/{planId}/overload-recommendations` | Coach or trainee |

**Total inventoried endpoints: 37.**

## Business logic snapshot

### Plan lifecycle and ownership

`CoachingPlanService` owns plan creation, retrieval, updating, activation, and cancellation. `PlanDayService` handles days, plan exercises, and prescribed sets. Confirm current service ownership and state guards before changing any API behavior. A route-level Coach policy does not, by itself, prove that the authenticated coach owns a plan.

### Session workflow

1. A trainee starts a session for a plan/day via `POST /api/plans/{planId}/days/{dayId}/sessions`.
2. The trainee records actual performance against one or more prescribed set IDs via `POST /api/sessions/{id}/performances`.
3. A specific record can be changed through `PUT /api/sessions/{id}/performances/{performanceId}` while the relevant session/state rules permit it.
4. The trainee completes the session via `POST /api/sessions/{id}/complete`.
5. Session listing/details, performances, and the report are read through the corresponding GET endpoints.

Service code enforces session ownership/state and validates that set IDs belong to the session’s workout day. Performance uniqueness is also represented in EF/database configuration. Confirm exact HTTP status mapping from controllers/middleware before writing API clients.

### Session report

`WorkoutSessionService` calculates report values in the service layer; no separate snapshot table is required for live reports. `SessionReportDto` includes session state/report status, exercise and set details, counts, percentages, volume, and flags/statuses for missing, invalid, or unmatched/duplicate records.

- Report logic supports `InProgress` (provisional) and `Completed` sessions according to existing tests.
- `PrescribedSetsCount` represents target set count; missing and invalid performance are exposed separately.
- Rep range compliance and rep attainment are separate concepts. `SetsWithinRepTargetCount` is a count; `RepTargetCompliancePercentage` is its percentage over valid comparable recorded sets. `RepAttainmentPercentage` uses actual reps against summed `TargetMinReps` for valid recorded sets, as stated in the DTO basis.
- Load attainment compares valid recorded sets with positive target weight; zero-weight prescriptions are not a meaningful denominator for load attainment.
- Target volume includes all prescribed sets, while actual volume includes valid recorded sets only. Interpret partial reports using missing/invalid counts.
- Missing data must not be represented as a successful result. Invalid, unmatched, or duplicate records have their own handling/counts.

### Adherence and weekly frequency

`PlanDay.SessionsPerWeek` defines target frequency for that specific workout day. `PlanAdherenceCalculator` works across plan dates and anchored weeks, including a fractional contribution for partial weeks. Completed sessions are credited toward expected frequency; extra sessions are counted according to the implementation’s per-day/per-week rule. The plan’s start date may be mid-week, so the first/last week can have fractional expected frequency rather than assuming the plan begins on a universal week boundary.

Current caveat from static review: plan progress appears to calculate over the **full plan date range**, including future dates, rather than only dates elapsed as of today. This can lower the displayed adherence during an active plan. Clarify with the user whether adherence should be lifetime-to-date, full-plan projection, or a requested date range before changing it.

### Progressive overload recommendations

`PlanOverloadRecommendationCalculator` / `ProgressService` produce recommendations per prescribed set; they do not modify the plan automatically. Existing tests cover the required consecutive successful completed sessions (currently 3), ignored in-progress sessions, missing/invalid/below-target outcomes, zero-load targets, and duplicate handling. Reconfirm exact qualifying rule in the current code before changing or explaining recommendation behavior.

## Migrations and database safety

Migrations seen during the audit:

1. `20261026111110_initialcreate`
2. `20261028075908_AddPlanExerciseSetsAndDayFrequency`

The read-only migration listing showed both without a pending marker at audit time. That only reflects the database resolved by the command/configuration at that moment; verify the intended target before any later operation. Do not run `dotnet ef database update` unless the user explicitly asks to apply migrations to a clearly identified database. Never infer that a migration listing authorizes an update.

## Verification history and current audit status

Read-only audit performed on 2026-10-28:

- Build command: `dotnet build Muscles_Hub.csproj --no-restore` — succeeded, 0 errors, 2 `CS8981` warnings related to lowercase migration class `initialcreate`.
- Existing test command: `dotnet test ..\Muscles_Hub.Tests\Muscles_Hub.Tests.csproj --no-restore --verbosity minimal` — 16 passed, 0 failed, 0 skipped.
- Tests are service/unit-level tests using in-memory data, not a complete HTTP/API security suite.
- Migration listing showed the two migrations above without a pending marker. No migration was applied in the audit.
- A read-only Swagger HTTP check to `http://localhost:5137` and `https://localhost:7185` received connection refused. The app was not started because application startup can seed the configured database.
- No API requests that write data were made. No isolated API test environment was available or identified.
- Endpoint-level execution: **0 PASS, 0 FAIL, 37 BLOCKED**. Auth variants, invalid input, ownership probes, DB side effects, and all other runtime scenarios remain unverified.
- Git status showed `No commits yet on master` and multiple untracked paths, including parent-directory entries. With no commit baseline and broad untracked content, status cannot establish which files were pre-existing. Preserve all such files.
- No intentional source, config, database, or migration changes were made during this audit.

### Static issues to recheck before remediation

These are **unconfirmed static findings**, not observed HTTP failures:

1. **Potential delete failure: plan exercise with prescribed sets.** `PlanDayService.RemovePlanExerciseAsync` removes a plan exercise while `PlanExerciseSet -> PlanExercise` is configured with `DeleteBehavior.Restrict`. Deleting an exercise that has sets may hit an FK constraint and surface as an unhandled error. Verify only in an isolated database.
2. **Potential delete failure: plan day with plan exercises.** `PlanDayService.DeletePlanDayAsync` checks for sessions but appears to delete a day without handling existing plan exercises, whose relationship is restrictive. Verify only in an isolated database.
3. **Progress integrity review.** `ProgressService.GetPlanProgressAsync` appeared not to require `WorkoutSession.TraineeId` to equal the plan trainee when selecting sessions. Determine whether database/service invariants make mismatch impossible; if not, include the user filter.
4. **Completion notes.** `CompleteWorkoutSessionDto` includes notes, but the inspected session entity has no notes field and service completion path appeared not to persist them. Confirm whether notes are intended behavior.
5. **Active-plan adherence semantics.** Full-period denominator includes future dates; confirm expected product semantics.

For each item, inspect current lines and tests before making changes; then add appropriate tests only if authorized. The API audit did not confirm any of these as runtime failures.

## Suggested next verification phase (not yet performed)

To close runtime coverage safely, first identify or provision an explicitly approved isolated SQL Server test database and safe test accounts/data. Then run endpoint scenarios covering:

- No token, malformed/expired token, wrong role, correct role, and ownership boundary for each protected controller.
- Registration/login validation and trainee-only role assignment.
- Plan create/update/activate/cancel state behavior and ownership.
- Day frequency boundaries and mid-week plan start adherence.
- Per-set prescription validation, duplicate set/order behavior, and parent/child mismatch IDs.
- Session start, multiple exercises/sets, duplicate performance, invalid performance, update, completion, and post-completion mutation.
- Provisional/completed report metrics, missing/invalid records, zero-weight sets, and cross-user access.
- Overload threshold, in-progress exclusion, missing/invalid records, and no automatic prescription edits.
- Restricted-delete cases found above.

Capture actual HTTP status/response and database before/after state. Do not call any scenario PASS based only on code inspection. If safe environment setup requires changing config or adding test code, pause and request approval before that setup.

## Working conventions

The repository has `CSHARP_DOTNET_STANDARDS.md` and `NAMING_CONVENTIONS.md`; consult them before coding. The standards prefer thin controllers, business rules in services, async EF operations, explicit DTOs, and restrictive deletion for historical records. Use the current established style where it differs from these documents, and call out conflicts rather than making broad refactors.

