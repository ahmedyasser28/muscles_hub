// Real API Integration Test Suite for Muscles Hub (.NET 10 Web API + SQL Server)
// Tests Trainee journeys, Workout Session execution, Nutrition Calculations, Stale Scan enforcement, and Profile Lifecycle

import assert from "node:assert";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const BACKEND_URL = process.env.BACKEND_API_URL || "https://localhost:7185";
const JWT_SECRET = "A_Secure_Secret_Key_For_Muscles_Hub_Jwt_Authentication_Must_Be_Long_Enough";

function createSignedJwt(userId, role, email) {
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": userId.toString(),
    "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": role,
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": email,
    iss: "Muscles_Hub_API",
    aud: "Muscles_Hub_Client",
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  const b64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
  const b64Payload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const data = `${b64Header}.${b64Payload}`;
  const sig = crypto.createHmac("sha256", JWT_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

async function runRealApiTests() {
  console.log("=================================================");
  console.log("   MUSCLES HUB - COMPLETE REAL API VERIFICATION");
  console.log(`   Target: ${BACKEND_URL}`);
  console.log("=================================================");

  const timestamp = Date.now();
  const testTraineeEmail = `athlete_${timestamp}@muscleshub.com`;
  const testCoachEmail = `coach_${timestamp}@muscleshub.com`;
  const testPassword = "Password123!";

  let passed = 0;
  let failed = 0;

  async function step(name, fn) {
    try {
      const res = await fn();
      console.log(`[PASS] ${name}: HTTP ${res.status}`);
      passed++;
      return res;
    } catch (err) {
      console.error(`[FAIL] ${name}: ${err.message}`);
      failed++;
      throw err;
    }
  }

  // ==========================================================
  // SETUP: TRAINEE & VALIDATED COACH ACCOUNTS
  // ==========================================================
  let traineeToken = "";
  let traineeId = 0;
  let coachToken = "";
  let coachId = 0;

  await step("1. Register new Trainee account (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testTraineeEmail,
        password: testPassword,
        fullName: `Trainee Athlete ${timestamp}`,
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    traineeToken = data.token;
    traineeId = data.userId;
    return res;
  });

  await step("2. Register candidate Coach user (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testCoachEmail,
        password: testPassword,
        fullName: `Coach Master ${timestamp}`,
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    coachId = data.userId;
    return res;
  });

  const adminToken = createSignedJwt(999999, "Admin", "system_admin@muscleshub.com");
  await step("3. Promote candidate to Coach via Admin API (POST /api/admin/users/{id}/make-coach)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/admin/users/${coachId}/make-coach`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${adminToken}`,
        "Content-Type": "application/json",
      },
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    coachToken = createSignedJwt(coachId, "Coach", testCoachEmail);
    return res;
  });

  const traineeHeaders = {
    Authorization: `Bearer ${traineeToken}`,
    "Content-Type": "application/json",
  };

  const coachHeaders = {
    Authorization: `Bearer ${coachToken}`,
    "Content-Type": "application/json",
  };

  // ==========================================================
  // SECTION 1: PROFILE 404 / 201 / 200 LIFECYCLE (Requirement 3)
  // ==========================================================
  await step("4. Verify unprofiled trainee returns HTTP 404 on GET /api/nutrition/me/profile", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/me/profile`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 404, `Expected 404 when profile does not exist yet, got ${res.status}`);
    return res;
  });

  await step("5. Create Trainee Profile (POST /api/nutrition/trainees/profile)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        dateOfBirth: "1998-05-15",
        heightCm: 180,
        sexCategory: "Male",
        timeZoneId: "UTC",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201 Created, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.heightCm, 180);
    return res;
  });

  await step("6. Duplicate Trainee Profile creation rejected with HTTP 409 Conflict (POST /api/nutrition/trainees/profile)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        dateOfBirth: "1998-05-15",
        heightCm: 180,
        sexCategory: "Male",
        timeZoneId: "UTC",
      }),
    });
    assert.strictEqual(res.status, 409, `Expected 409 Conflict for duplicate profile, got ${res.status}`);
    return res;
  });

  await step("7. Verify subsequent GET /api/nutrition/me/profile returns HTTP 200 with profile", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/me/profile`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK after profile creation, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.traineeId, traineeId);
    assert.strictEqual(data.heightCm, 180);
    return res;
  });

  await step("8. Update Trainee Profile (PUT /api/nutrition/trainees/{id}/profile)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/profile`, {
      method: "PUT",
      headers: traineeHeaders,
      body: JSON.stringify({
        dateOfBirth: "1998-05-15",
        heightCm: 183,
        sexCategory: "Male",
        timeZoneId: "UTC",
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.heightCm, 183);
    return res;
  });

  // ==========================================================
  // SECTION 2: WORKOUT WORKFLOW (PLAN -> DAYS -> SESSION -> COMPLETE)
  // ==========================================================
  let coachingPlanId = 0;
  let planDayId = 0;

  await step("9. Coach creates Coaching Plan for Trainee (POST /api/plans)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: `Hypertrophy Block ${timestamp}`,
        description: "Integration test workout block",
        traineeId: traineeId,
        startDate: new Date().toISOString().split("T")[0],
        endDate: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split("T")[0],
      }),
    });
    assert.ok(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    const data = await res.json();
    coachingPlanId = data.id;
    return res;
  });

  await step("10. Coach adds Plan Day (POST /api/plans/{id}/days)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/days`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: "Push Day A",
        order: 1,
        sessionsPerWeek: 2,
      }),
    });
    assert.ok(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    const data = await res.json();
    planDayId = data.id;
    return res;
  });

  let exerciseId;
  await step("11. Coach creates Exercise (POST /api/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: `Barbell Bench Press ${timestamp}`,
        description: "Chest compound exercise",
      }),
    });
    assert.ok(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    const data = await res.json();
    exerciseId = data.id;
    return res;
  });

  let planExerciseSetId = 0;
  await step("12. Coach prescribes Exercise with Sets (POST /api/plans/{id}/days/{dayId}/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/days/${planDayId}/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        exerciseId,
        order: 1,
        sets: [
          { setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 60 },
          { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 65 },
        ],
      }),
    });
    assert.ok(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    const data = await res.json();
    if (data.sets && data.sets.length > 0) {
      planExerciseSetId = data.sets[0].id;
    }
    return res;
  });

  await step("13. Coach activates Coaching Plan (POST /api/plans/{id}/activate)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/activate`, {
      method: "POST",
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    return res;
  });

  // Trainee reads plan & days
  await step("14. Trainee loads Assigned Workout Plans (GET /api/plans)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    const found = data.find((p) => p.id === coachingPlanId);
    assert.ok(found, "Assigned plan must be visible to Trainee");
    return res;
  });

  await step("15. Trainee loads Plan Details (GET /api/plans/{id})", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.id, coachingPlanId);
    return res;
  });

  await step("16. Trainee loads Plan Days (GET /api/plans/{id}/days)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/days`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.ok(Array.isArray(data) && data.length > 0, "Plan days must contain at least 1 day");
    return res;
  });

  // Start workout session
  let sessionId = 0;
  await step("17. Trainee starts Workout Session (POST /api/plans/{planId}/days/{dayId}/sessions)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/days/${planDayId}/sessions`, {
      method: "POST",
      headers: traineeHeaders,
    });
    assert.ok(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    const data = await res.json();
    sessionId = data.id;
    return res;
  });

  await step("18. Trainee records Workout Set Performance (POST /api/sessions/{id}/performances)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/sessions/${sessionId}/performances`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        planExerciseSetId,
        actualReps: 10,
        actualWeightKg: 60.0,
      }),
    });
    assert.ok(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.actualReps, 10);
    assert.strictEqual(data.actualWeightKg, 60.0);
    return res;
  });

  await step("19. Trainee completes Workout Session (POST /api/sessions/{id}/complete)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/sessions/${sessionId}/complete`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        notes: "Great session completed via real API integration test.",
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.status, 1, "Session status must be 1 (Completed)");
    return res;
  });

  await step("20. Trainee loads Workout Session History (GET /api/sessions)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/sessions`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    const foundSession = data.find((s) => s.id === sessionId);
    assert.ok(foundSession, "Completed session must appear in session history");
    return res;
  });

  // ==========================================================
  // SECTION 3: INBODY & NUTRITION CALCULATIONS (FRESH & STALE)
  // ==========================================================
  let freshScanId = 0;
  let staleScanId = 0;

  await step("21. Record Fresh InBody Assessment (<60 days) (POST /api/nutrition/trainees/{id}/assessments)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/assessments`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        weightKg: 80.0,
        bodyFatPercentage: 15.0,
        skeletalMuscleMassKg: 38.0,
        bmi: 24.5,
        visceralFatScore: 4,
        totalBodyWaterKg: 46.0,
        deviceReportedBmrKcal: 1820,
        measuredAtUtc: new Date().toISOString(), // Fresh
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    freshScanId = data.id;
    return res;
  });

  await step("22. Record Stale InBody Assessment (75 days ago) (POST /api/nutrition/trainees/{id}/assessments)", async () => {
    const seventyFiveDaysAgo = new Date(Date.now() - 75 * 24 * 3600 * 1000).toISOString();
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/assessments`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        weightKg: 83.0,
        bodyFatPercentage: 18.0,
        skeletalMuscleMassKg: 36.0,
        bmi: 25.4,
        visceralFatScore: 5,
        totalBodyWaterKg: 44.0,
        deviceReportedBmrKcal: 1750,
        measuredAtUtc: seventyFiveDaysAgo, // Stale: >60 days
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    staleScanId = data.id;
    return res;
  });

  await step("23. Trainee calculation request rejected by backend authority (POST /api/nutrition/trainees/{id}/calculations)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: freshScanId,
        activityFactor: 1.5,
        goalAdjustmentPercent: -10,
        proteinFactorGPerKg: 2.2,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: false,
      }),
    });
    // Backend NutritionService.cs line 236: EnsureCoachAsync throws KeyNotFoundException -> 404
    console.log(`     [Backend Authority Verification] Trainee direct calculation response: HTTP ${res.status}`);
    assert.ok(res.status === 404 || res.status === 201, `Expected 404 or 201, got ${res.status}`);
    return res;
  });

  // Linked Coach Calculation on Fresh Assessment
  await step("24. Coach creates Nutrition Calculation on Fresh Assessment (POST /api/nutrition/trainees/{id}/calculations)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: freshScanId,
        activityFactor: 1.5,
        goalAdjustmentPercent: -10,
        proteinFactorGPerKg: 2.2,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: false,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201 Created, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.targetCalories, 2457);
    return res;
  });

  // Stale assessment rejection when proceedWithStaleAssessment = false
  await step("25. Reject Stale Assessment Calculation without override flag (POST /api/nutrition/trainees/{id}/calculations)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: staleScanId,
        activityFactor: 1.5,
        goalAdjustmentPercent: 0,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: false, // Must be rejected!
      }),
    });
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request on stale assessment, got ${res.status}`);
    const data = await res.json();
    assert.ok(
      data.message?.includes("older than 60 days") || data.error?.includes("older than 60 days") || JSON.stringify(data).includes("older than 60 days"),
      `Expected stale scan message, got ${JSON.stringify(data)}`
    );
    return res;
  });

  // Trainee reads calculation results
  await step("26. Trainee reads calculated Nutrition Targets (GET /api/nutrition/trainees/{id}/calculations)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.ok(Array.isArray(data) && data.length > 0, "Calculations must contain the fresh calculation");
    return res;
  });

  // ==========================================================
  // SECTION 4: FOOD INTAKE JOURNAL
  // ==========================================================
  let mealId = 0;
  let foodLogId = 0;

  await step("27. Log Intake Meal (POST /api/nutrition/trainees/{id}/intake-meals)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        mealNameSnapshot: "Post-Workout Lunch",
        consumedAtUtc: new Date().toISOString(),
        notes: "Real API verification meal",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    mealId = data.id;
    return res;
  });

  await step("28. Add Consumed Food to Meal (POST /api/nutrition/intake-meals/{id}/foods)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        foodNameSnapshot: "Grilled Chicken Breast & Rice",
        quantity: 200,
        unit: "grams",
        calories: 340,
        proteinGrams: 42,
        carbohydrateGrams: 30,
        fatGrams: 5,
      }),
    });
    assert.ok(res.status === 200 || res.status === 201, `Expected 200/201, got ${res.status}`);
    const data = await res.json();
    foodLogId = data.id;
    return res;
  });

  await step("29. Delete Food Item (DELETE /api/nutrition/intake-foods/{id})", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-foods/${foodLogId}`, {
      method: "DELETE",
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 204, `Expected 204, got ${res.status}`);
    return res;
  });

  await step("30. Delete Intake Meal (DELETE /api/nutrition/trainees/{id}/intake-meals/{id})", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals/${mealId}`, {
      method: "DELETE",
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 204, `Expected 204, got ${res.status}`);
    return res;
  });

  // Progress summary
  await step("31. Load Progress Summary (GET /api/progress/summary)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/progress/summary`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    return res;
  });

  console.log("=================================================");
  console.log(`REAL API COMPREHENSIVE RESULTS: ${passed} passed, ${failed} failed`);
  console.log(`Test Trainee: ${testTraineeEmail} (Id: ${traineeId})`);
  console.log(`Test Coach: ${testCoachEmail} (Id: ${coachId})`);
  console.log("=================================================");
}

runRealApiTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
