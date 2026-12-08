// Real API Integration Test Suite for Muscles Hub Milestone 4: Coach Experience
// Tests Coach-athlete ownership, workout coaching plans, progressive overload engine,
// InBody scan diagnostic recording, authoritative caloric calculations, stale scan overrides,
// calculation confirmation, nutrition plans with meals and foods, and coach security boundaries.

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

async function runCoachIntegrationTests() {
  console.log("=================================================");
  console.log("   MUSCLES HUB - MILESTONE 4 COACH INTEGRATION");
  console.log(`   Target API: ${BACKEND_URL}`);
  console.log("=================================================");

  const timestamp = Date.now();
  const testTraineeEmail = `athlete_${timestamp}@muscleshub.com`;
  const testUnassignedTraineeEmail = `unassigned_${timestamp}@muscleshub.com`;
  const testCoachEmail = `coach_${timestamp}@muscleshub.com`;
  const testPassword = "Password123!";

  let passed = 0;
  let failed = 0;

  async function step(name, fn) {
    try {
      const res = await fn();
      const statusText = res && res.status !== undefined ? `HTTP ${res.status}` : "OK";
      console.log(`[PASS] ${name}: ${statusText}`);
      passed++;
      return res;
    } catch (err) {
      console.error(`[FAIL] ${name}: ${err.message}`);
      failed++;
      throw err;
    }
  }

  // Variables populated across steps
  let traineeId = 0;
  let traineeToken = "";
  let unassignedTraineeId = 0;
  let coachId = 0;
  let coachToken = "";
  let exerciseId = 0;
  let planId = 0;
  let dayId = 0;
  let freshScanId = 0;
  let staleScanId = 0;
  let calculationId = 0;
  let nutritionPlanId = 0;
  let mealId = 0;

  // 1. Setup Trainee
  await step("1. Register assigned Trainee account (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testTraineeEmail,
        password: testPassword,
        fullName: `Assigned Athlete ${timestamp}`,
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    traineeId = data.userId;
    traineeToken = data.token;
    return res;
  });

  // Setup Trainee Profile
  await step("2. Create Trainee Profile (POST /api/nutrition/trainees/profile)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${traineeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        dateOfBirth: "1997-03-20",
        heightCm: 182,
        sexCategory: "Male",
        timeZoneId: "UTC",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    return res;
  });

  // 2. Setup Unassigned Trainee
  await step("3. Register unassigned Trainee account (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testUnassignedTraineeEmail,
        password: testPassword,
        fullName: `Unassigned Athlete ${timestamp}`,
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    unassignedTraineeId = data.userId;
    return res;
  });

  // 3. Setup Coach
  await step("4. Register Coach candidate account (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: testCoachEmail,
        password: testPassword,
        fullName: `Master Coach ${timestamp}`,
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    coachId = data.userId;
    return res;
  });

  const adminToken = createSignedJwt(999999, "Admin", "admin@muscleshub.com");
  await step("5. Promote candidate to Coach via Admin API (POST /api/admin/users/{id}/make-coach)", async () => {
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

  const coachHeaders = {
    Authorization: `Bearer ${coachToken}`,
    "Content-Type": "application/json",
  };

  // 4. Workout Management: Exercises
  await step("6. Coach creates custom exercise in library (POST /api/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: `Barbell Incline Press ${timestamp}`,
        description: "Upper pectoral compound pressing movement on 30-degree incline bench",
        category: "Chest",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    exerciseId = data.id;
    assert.ok(exerciseId > 0, "Expected valid exercise id");
    return res;
  });

  await step("7. Coach reads exercise library (GET /api/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/exercises`, {
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const list = await res.json();
    assert.ok(Array.isArray(list) && list.some((e) => e.id === exerciseId), "Created exercise not found in library");
    return res;
  });

  // 5. Workout Management: Coaching Plan
  await step("8. Coach creates Coaching Plan for Trainee (POST /api/plans)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        traineeId: traineeId,
        name: `Hypertrophy Block A ${timestamp}`,
        description: "Mesocycle 1 - Progressive volume overload with 3-day split",
        startDate: "2026-11-05",
        endDate: "2026-12-31",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    planId = data.id;
    assert.strictEqual(data.traineeId, traineeId, "Trainee ID mismatch in created plan");
    assert.strictEqual(data.status, 0, "Expected initial Draft status (0)");
    return res;
  });

  await step("9. Coach verifies assigned trainee in plans list (GET /api/plans)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans`, {
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const plans = await res.json();
    assert.ok(plans.some((p) => p.id === planId && p.traineeId === traineeId), "Plan not in coach's plan list");
    return res;
  });

  // 6. Plan Days & Prescribed Sets
  await step("10. Coach creates Plan Day (POST /api/plans/{id}/days)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${planId}/days`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: "Push Day - Hypertrophy Focus",
        order: 1,
        sessionsPerWeek: 2,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    dayId = data.id;
    assert.ok(dayId > 0, "Expected valid plan day id");
    return res;
  });

  await step("11. Coach prescribes Exercise with Sets (POST /api/plans/{id}/days/{dayId}/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${planId}/days/${dayId}/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        exerciseId: exerciseId,
        order: 1,
        sets: [
          { setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 70 },
          { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 75 },
          { setNumber: 3, targetMinReps: 6, targetMaxReps: 8, targetWeightKg: 80 },
        ],
      }),
    });
    assert.ok(res.status === 200 || res.status === 201, `Expected 200 or 201, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.exerciseId, exerciseId, "Exercise ID mismatch");
    assert.ok(data.sets && data.sets.length === 3, "Expected 3 prescribed sets");
    return res;
  });

  await step("12. Coach activates Coaching Plan (POST /api/plans/{id}/activate)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${planId}/activate`, {
      method: "POST",
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.message, "Plan activated successfully.");
    return res;
  });

  await step("13. Coach queries Overload Recommendations (GET /api/progress/plans/{id}/overload-recommendations)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/progress/plans/${planId}/overload-recommendations`, {
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.ok(data.recommendations !== undefined, "Expected recommendations payload");
    return res;
  });

  // 7. Nutrition Assessments (Fresh & Stale Scans)
  await step("14. Coach records Fresh InBody Scan for athlete (POST /api/nutrition/trainees/{id}/assessments)", async () => {
    const nowIso = new Date().toISOString();
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/assessments`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        measuredAtUtc: nowIso,
        weightKg: 82.5,
        skeletalMuscleMassKg: 40.2,
        bodyFatPercentage: 14.5,
        deviceReportedBmrKcal: 1850,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    freshScanId = data.id;
    assert.ok(freshScanId > 0, "Expected valid assessment ID");
    return res;
  });

  await step("15. Coach records Stale (>60 days) InBody Scan (POST /api/nutrition/trainees/{id}/assessments)", async () => {
    // 90 days ago
    const staleDate = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/assessments`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        measuredAtUtc: staleDate,
        weightKg: 85.0,
        skeletalMuscleMassKg: 39.0,
        bodyFatPercentage: 18.0,
        deviceReportedBmrKcal: 1780,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    staleScanId = data.id;
    assert.ok(staleScanId > 0, "Expected valid assessment ID");
    return res;
  });

  // 8. Stale Scan Guard & Explicit Authorized Override
  await step("16. Stale calculation without override fails (POST /api/nutrition/trainees/{id}/calculations => 400)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: staleScanId,
        activityFactor: 1.5,
        goalAdjustmentPercent: 10,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: false,
      }),
    });
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request for stale assessment without override, got ${res.status}`);
    const err = await res.json();
    const errorText = JSON.stringify(err);
    assert.ok(errorText.toLowerCase().includes("older than 60 days") || errorText.toLowerCase().includes("stale"), "Error does not mention stale assessment");
    return res;
  });

  await step("17. Coach executes authorized Stale Scan Override (POST /api/nutrition/trainees/{id}/calculations)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: staleScanId,
        activityFactor: 1.5,
        goalAdjustmentPercent: 10,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: true, // Authorized Coach override
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    calculationId = data.id;
    assert.strictEqual(data.staleAssessmentOverride, true, "Expected staleAssessmentOverride to be true");
    assert.ok(data.targetCalories > 0, "Expected targetCalories > 0");
    assert.ok(data.proteinGrams > 0, "Expected proteinGrams > 0");
    assert.strictEqual(data.isConfirmed, false, "Expected initial calculation to be unconfirmed");
    return res;
  });

  // 9. Coach Calculation Confirmation (Coach-only)
  await step("18. Coach confirms calculation target (POST /api/nutrition/calculations/{id}/confirm)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/calculations/${calculationId}/confirm`, {
      method: "POST",
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.isConfirmed, true, "Expected calculation to be confirmed");
    return res;
  });

  // 10. Nutrition Plan Creation, Daily Meals & Foods
  await step("19. Coach creates Nutrition Plan from confirmed calculation (POST /api/nutrition/trainees/{id}/plans)", async () => {
    const todayYmd = new Date().toISOString().slice(0, 10);
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/plans`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        nutritionCalculationId: calculationId,
        name: `Hypertrophy Caloric Surplus Plan ${timestamp}`,
        notes: "Strict 10% caloric surplus with 2.2g/kg protein prescription",
        startDate: todayYmd,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    nutritionPlanId = data.id;
    assert.ok(nutritionPlanId > 0, "Expected valid nutrition plan ID");
    return res;
  });

  await step("20. Coach adds daily meal template (POST /api/nutrition/plans/{id}/meals)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/plans/${nutritionPlanId}/meals`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: "Post-Workout Refuel",
        mealOrder: 1,
        timeOfDay: "12:30",
        notes: "Consume within 45 minutes of training session completion",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    mealId = data.id;
    assert.ok(mealId > 0, "Expected valid meal ID");
    return res;
  });

  await step("21. Coach adds prescribed food item to meal (POST /api/nutrition/meals/{id}/foods)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/meals/${mealId}/foods`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        foodName: "Grilled Chicken Breast with White Rice",
        quantity: 250,
        unit: "grams",
        caloriesKcal: 450,
        proteinGrams: 52,
        carbohydrateGrams: 48,
        fatGrams: 5,
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.foodName, "Grilled Chicken Breast with White Rice");
    assert.strictEqual(data.proteinGrams, 52);
    return res;
  });

  await step("22. Coach activates Nutrition Plan (POST /api/nutrition/plans/{id}/activate)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/plans/${nutritionPlanId}/activate`, {
      method: "POST",
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.status, "Active", "Expected Active status string");
    return res;
  });

  // 11. Athlete Intake Monitoring
  await step("23. Trainee logs Food Intake meal (POST /api/nutrition/trainees/{id}/intake-meals)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${traineeToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        mealNameSnapshot: "Pre-Workout High Protein Snack",
        consumedAtUtc: new Date().toISOString(),
        notes: "Banana and whey protein shake before bench press session",
      }),
    });
    assert.strictEqual(res.status, 201, `Expected 201, got ${res.status}`);
    return res;
  });

  await step("24. Coach reviews Trainee Food Intake logs (GET /api/nutrition/trainees/{id}/intake-meals)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const list = await res.json();
    assert.ok(Array.isArray(list) && list.length > 0, "Intake meal logs not returned for assigned trainee");
    return res;
  });

  // 12. Security Boundary: Unassigned Trainee Access Rejection
  await step("25. Security: Coach cannot read unassigned trainee profile (GET => 404)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${unassignedTraineeId}/profile`, {
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 404, `Expected 404 Not Found for unassigned trainee, got ${res.status}`);
    return res;
  });

  await step("26. Security: Coach cannot record scan for unassigned trainee (POST => 404)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${unassignedTraineeId}/assessments`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        measuredAtUtc: new Date().toISOString(),
        weightKg: 77.0,
        skeletalMuscleMassKg: 35.0,
        bodyFatPercentage: 16.0,
        deviceReportedBmrKcal: 1650,
      }),
    });
    assert.strictEqual(res.status, 404, `Expected 404 Not Found for unauthorized unassigned athlete, got ${res.status}`);
    return res;
  });

  console.log("\n=================================================");
  console.log(`   INTEGRATION VERIFICATION COMPLETE`);
  console.log(`   Passed: ${passed} / ${passed + failed}`);
  console.log("=================================================");
}

runCoachIntegrationTests().catch((err) => {
  console.error("\nFATAL TEST FAILURE:", err);
  process.exit(1);
});
