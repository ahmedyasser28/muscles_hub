// Full System Integration Test Suite for Muscles Hub Milestone 5
// Covers Admin Management, Coach Workflows, Trainee Experience, Optional Calories, and Security Boundaries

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
    exp: Math.floor(Date.now() / 1000) + 7200,
  };
  const b64Header = Buffer.from(JSON.stringify(header)).toString("base64url");
  const b64Payload = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const data = `${b64Header}.${b64Payload}`;
  const sig = crypto.createHmac("sha256", JWT_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

async function runFullSystemTests() {
  console.log("=================================================");
  console.log("   MUSCLES HUB - FULL SYSTEM INTEGRATION SUITE   ");
  console.log(`   Target API: ${BACKEND_URL}`);
  console.log("=================================================");

  const timestamp = Date.now();
  let passed = 0;
  let failed = 0;

  async function testStep(name, fn) {
    try {
      const res = await fn();
      const statusText = res && res.status !== undefined ? `HTTP ${res.status}` : "OK";
      console.log(`[PASS] ${name} (${statusText})`);
      passed++;
      return res;
    } catch (err) {
      console.error(`[FAIL] ${name}: ${err.message}`);
      failed++;
      throw err;
    }
  }

  // Tokens and IDs populated across steps
  const adminToken = createSignedJwt(999, "Admin", "admin@muscleshub.com");
  const adminHeaders = {
    Authorization: `Bearer ${adminToken}`,
    "Content-Type": "application/json",
  };

  let coachToken = "";
  let coachHeaders = {};
  let coachId = 0;

  let traineeToken = "";
  let traineeHeaders = {};
  let traineeId = 0;

  let unassignedTraineeToken = "";
  let unassignedTraineeHeaders = {};
  let unassignedTraineeId = 0;

  let promoTraineeId = 0;
  let ephemeralUserId = 0;

  let coachingPlanId = 0;
  let planDayId = 0;
  let exerciseId = 0;
  let assessmentId = 0;
  let staleAssessmentId = 0;
  let calculationId = 0;
  let nutritionPlanId = 0;
  let intakeMealId = 0;

  console.log("\n--- SECTION 1: SETUP TEST ACTORS ---");

  // 1.1 Register Assigned Trainee
  await testStep("1.1 Register Assigned Trainee (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `trainee_m5_${timestamp}@muscleshub.com`,
        password: "Password123!",
        fullName: "System Integration Trainee",
      }),
    });
    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    traineeId = data.userId;
    traineeToken = createSignedJwt(traineeId, "Trainee", `trainee_m5_${timestamp}@muscleshub.com`);
    traineeHeaders = { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" };
    assert.ok(traineeId > 0);
    return res;
  });

  // 1.2 Trainee Profile Creation
  await testStep("1.2 Create Trainee Profile (POST /api/nutrition/trainees/profile)", async () => {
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
    assert.strictEqual(res.status, 201);
    return res;
  });

  // 1.3 Register Unassigned Trainee
  await testStep("1.3 Register Unassigned Trainee (POST /api/auth/register)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `unassigned_m5_${timestamp}@muscleshub.com`,
        password: "Password123!",
        fullName: "Unassigned Trainee",
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    unassignedTraineeId = data.userId;
    unassignedTraineeToken = createSignedJwt(unassignedTraineeId, "Trainee", `unassigned_m5_${timestamp}@muscleshub.com`);
    unassignedTraineeHeaders = { Authorization: `Bearer ${unassignedTraineeToken}`, "Content-Type": "application/json" };
    assert.ok(unassignedTraineeId > 0);
    return res;
  });

  // 1.4 Register Candidate for Promotion
  await testStep("1.4 Register Candidate for Promotion", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `promocandidate_${timestamp}@muscleshub.com`,
        password: "Password123!",
        fullName: "Candidate For Promotion",
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    promoTraineeId = data.userId;
    assert.ok(promoTraineeId > 0);
    return res;
  });

  // 1.5 Register Ephemeral User for Deletion Test
  await testStep("1.5 Register Ephemeral Trainee for Deletion Test", async () => {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `ephemeral_${timestamp}@muscleshub.com`,
        password: "Password123!",
        fullName: "Ephemeral Clean Account",
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    ephemeralUserId = data.userId;
    assert.ok(ephemeralUserId > 0);
    return res;
  });

  // 1.6 Setup Primary Coach via Admin Promotion
  await testStep("1.6 Register and Promote Primary Coach", async () => {
    const regRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: `primary_coach_${timestamp}@muscleshub.com`,
        password: "Password123!",
        fullName: "Head Coach M5",
      }),
    });
    assert.strictEqual(regRes.status, 200);
    const regData = await regRes.json();
    coachId = regData.userId;

    const promoRes = await fetch(`${BACKEND_URL}/api/admin/users/${coachId}/make-coach`, {
      method: "POST",
      headers: adminHeaders,
    });
    assert.strictEqual(promoRes.status, 200);
    coachToken = createSignedJwt(coachId, "Coach", `primary_coach_${timestamp}@muscleshub.com`);
    coachHeaders = { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" };
    return promoRes;
  });

  console.log("\n--- SECTION 2: ADMIN USER MANAGEMENT & DELETION RULES ---");

  // 2.1 Admin Lists Trainees
  await testStep("2.1 Admin Lists Trainees (GET /api/admin/users)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/admin/users`, {
      headers: adminHeaders,
    });
    assert.strictEqual(res.status, 200);
    const list = await res.json();
    assert.ok(Array.isArray(list), "Trainees should be an array");
    assert.ok(list.some((u) => u.userId === traineeId || u.id === traineeId));
    return res;
  });

  // 2.2 Admin Lists Coaches
  await testStep("2.2 Admin Lists Coaches (GET /api/admin/users/coaches)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/admin/users/coaches`, {
      headers: adminHeaders,
    });
    assert.strictEqual(res.status, 200);
    const list = await res.json();
    assert.ok(Array.isArray(list), "Coaches should be an array");
    assert.ok(list.some((u) => u.userId === coachId || u.id === coachId));
    return res;
  });

  // 2.3 Admin Promotes Trainee to Coach
  await testStep("2.3 Admin Promotes Trainee to Coach (POST /api/admin/users/{id}/make-coach)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/admin/users/${promoTraineeId}/make-coach`, {
      method: "POST",
      headers: adminHeaders,
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.role, "Coach");

    // Verify user now appears in coaches list
    const coachListRes = await fetch(`${BACKEND_URL}/api/admin/users/coaches`, {
      headers: adminHeaders,
    });
    const coaches = await coachListRes.json();
    assert.ok(coaches.some((c) => (c.userId || c.id) === promoTraineeId), "Promoted user should appear in coaches list");
    return res;
  });

  // 2.4 Admin Deletes Clean User (No Related Records) -> 204 NoContent
  await testStep("2.4 Admin Deletes User Without Records (DELETE /api/admin/users/{id} -> 204)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/admin/users/${ephemeralUserId}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    assert.strictEqual(res.status, 204, `Expected 204 NoContent, got ${res.status}`);
    return res;
  });

  console.log("\n--- SECTION 3: COACH WORKOUT MANAGEMENT ---");

  // 3.1 Coach Adds Exercise to Library
  await testStep("3.1 Coach Adds Exercise to Library (POST /api/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: `Incline Barbell Bench_${timestamp}`,
        description: "Set bench to 30 degrees. Retract scapula, lower barbell under control.",
        category: "Chest",
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    exerciseId = data.id;
    assert.ok(exerciseId > 0);
    return res;
  });

  // 3.2 Coach Creates Workout Coaching Plan (Establishes Coach-Trainee Relational Link)
  await testStep("3.2 Coach Creates Workout Plan for Trainee (POST /api/plans)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        traineeId: traineeId,
        name: "Milestone 5 Hypertrophy Foundation",
        description: "Authoritative coach-designed 4-week strength & progression block",
        startDate: "2026-11-05",
        endDate: "2026-12-31",
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    coachingPlanId = data.id;
    assert.ok(coachingPlanId > 0);
    return res;
  });

  // 3.3 Coach Adds Plan Day
  await testStep("3.3 Coach Adds Plan Day (POST /api/plans/{id}/days)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/days`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: "Day 1 - Heavy Push Focus",
        order: 1,
        sessionsPerWeek: 2,
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    planDayId = data.id;
    assert.ok(planDayId > 0);
    return res;
  });

  // 3.4 Coach Prescribes Exercise to Day
  await testStep("3.4 Coach Prescribes Exercise with Sets (POST /api/plans/{id}/days/{dayId}/exercises)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/days/${planDayId}/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        exerciseId: exerciseId,
        order: 1,
        sets: [
          { setNumber: 1, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 80 },
          { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 85 },
        ],
      }),
    });
    assert.ok(res.status === 200 || res.status === 201);
    return res;
  });

  // 3.5 Coach Activates Plan
  await testStep("3.5 Coach Activates Coaching Plan (POST /api/plans/{id}/activate)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/plans/${coachingPlanId}/activate`, {
      method: "POST",
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.message, "Plan activated successfully.");
    return res;
  });

  console.log("\n--- SECTION 4: COACH NUTRITION & CALORIC ENGINE ---");

  // 4.1 Coach Records Fresh InBody Assessment
  await testStep("4.1 Coach Records Fresh Assessment (POST /api/nutrition/trainees/{id}/assessments)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/assessments`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        measuredAtUtc: new Date().toISOString(),
        weightKg: 82.5,
        skeletalMuscleMassKg: 40.2,
        bodyFatPercentage: 14.5,
        deviceReportedBmrKcal: 1850,
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assessmentId = data.id;
    assert.ok(assessmentId > 0);
    return res;
  });

  // 4.2 Coach Records Stale InBody Assessment (80 days ago)
  await testStep("4.2 Coach Records Stale Assessment (80 Days Old)", async () => {
    const staleDate = new Date(Date.now() - 80 * 86400000).toISOString();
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
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    staleAssessmentId = data.id;
    assert.ok(staleAssessmentId > 0);
    return res;
  });

  // 4.3 Stale Scan Without Override Fails (400 Bad Request)
  await testStep("4.3 Stale Scan Calculation Without Override Fails (400)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: staleAssessmentId,
        activityFactor: 1.5,
        goalAdjustmentPercent: 10,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: false,
      }),
    });
    assert.strictEqual(res.status, 400);
    const err = await res.json();
    const errText = JSON.stringify(err).toLowerCase();
    assert.ok(errText.includes("stale") || errText.includes("60 days"));
    return res;
  });

  // 4.4 Coach Overrides Stale Assessment (proceedWithStaleAssessment: true)
  await testStep("4.4 Coach Explicitly Overrides Stale Assessment", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: staleAssessmentId,
        activityFactor: 1.5,
        goalAdjustmentPercent: 10,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: true,
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    assert.strictEqual(data.staleAssessmentOverride, true);
    return res;
  });

  // 4.5 Coach Calculates Nutrition with Fresh Assessment
  await testStep("4.5 Coach Calculates Nutrition Using Fresh Assessment", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        inBodyAssessmentId: assessmentId,
        activityFactor: 1.5,
        goalAdjustmentPercent: 10,
        proteinFactorGPerKg: 2.0,
        fatFactorGPerKg: 0.8,
        proceedWithStaleAssessment: false,
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    calculationId = data.id;
    assert.strictEqual(data.isConfirmed, false);
    assert.ok(data.targetCalories > 0);
    assert.ok(data.proteinGrams > 0);
    return res;
  });

  // 4.6 Coach Confirms Calculation
  await testStep("4.6 Coach Confirms Calculation (POST /api/nutrition/calculations/{id}/confirm)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/calculations/${calculationId}/confirm`, {
      method: "POST",
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.isConfirmed, true);
    return res;
  });

  // 4.7 Coach Creates Nutrition Plan With Meals and Foods
  await testStep("4.7 Coach Creates Complete Nutrition Plan with Meals and Foods", async () => {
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
    assert.strictEqual(res.status, 201);
    const planData = await res.json();
    nutritionPlanId = planData.id;

    // Add meal to nutrition plan
    const mealRes = await fetch(`${BACKEND_URL}/api/nutrition/plans/${nutritionPlanId}/meals`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        name: "Post-Workout Fuel",
        mealOrder: 1,
        timeOfDay: "12:30",
        notes: "Consume within 45 min",
      }),
    });
    assert.strictEqual(mealRes.status, 201);
    const mealData = await mealRes.json();

    // Add prescribed food
    const foodRes = await fetch(`${BACKEND_URL}/api/nutrition/meals/${mealData.id}/foods`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        foodName: "Steamed Jasmine Rice & Salmon",
        quantity: 300,
        unit: "grams",
        caloriesKcal: 520,
        proteinGrams: 42,
        carbohydrateGrams: 65,
        fatGrams: 10,
      }),
    });
    assert.strictEqual(foodRes.status, 201);
    return res;
  });

  console.log("\n--- SECTION 5: TRAINEE EXPERIENCE & OPTIONAL CALORIES ---");

  // 5.1 Trainee Creates Food Intake Meal
  await testStep("5.1 Trainee Creates Food Intake Meal (POST .../intake-meals)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        mealNameSnapshot: "Lunch Fuel",
        consumedAtUtc: new Date().toISOString(),
      }),
    });
    assert.strictEqual(res.status, 201);
    const data = await res.json();
    intakeMealId = data.id;
    assert.ok(intakeMealId > 0);
    return res;
  });

  // 5.2 Trainee Logs Food WITH Calories (e.g. 330 kcal)
  await testStep("5.2 Trainee Logs Food Item WITH Calories (330 kcal)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${intakeMealId}/foods`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        foodNameSnapshot: "Grilled Chicken Breast",
        quantity: 200,
        unit: "grams",
        calories: 330,
        proteinGrams: 62,
        carbohydrateGrams: 0,
        fatGrams: 7,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.foodNameSnapshot, "Grilled Chicken Breast");
    assert.strictEqual(data.calories, 330);
    return res;
  });

  // 5.3 Trainee Logs Food WITHOUT Calories (Optional Calories Requirement 8)
  await testStep("5.3 Trainee Logs Food Item WITHOUT Calories (Calories Omitted)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${intakeMealId}/foods`, {
      method: "POST",
      headers: traineeHeaders,
      body: JSON.stringify({
        foodNameSnapshot: "Fresh Mixed Salad",
        quantity: 1,
        unit: "bowl",
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.foodNameSnapshot, "Fresh Mixed Salad");
    assert.strictEqual(data.quantity, 1);
    assert.strictEqual(data.calories, null, "Backend binds omitted decimal to null; UI treats as unspecified");
    return res;
  });

  // 5.4 Trainee Reads Back Logged Intake Meals
  await testStep("5.4 Trainee Reads Back Intake Meals (Both Foods Present)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 200);
    const meals = await res.json();
    assert.ok(Array.isArray(meals));
    const meal = meals.find((m) => m.id === intakeMealId);
    assert.ok(meal, "Logged meal should exist in intake history");
    assert.strictEqual(meal.foods.length, 2, "Both food with calories and food without calories must be persisted");
    return res;
  });

  console.log("\n--- SECTION 6: ROLE & AUTHORIZATION BOUNDARIES ---");

  // 6.1 Admin Deletion of User WITH Records Fails With 409 Conflict
  await testStep("6.1 Admin Cannot Delete User With Related History (409 Conflict)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/admin/users/${traineeId}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    assert.strictEqual(res.status, 409, `Expected 409 Conflict, got ${res.status}`);
    const data = await res.json();
    assert.ok(
      data.message?.toLowerCase().includes("preserve") ||
      data.message?.toLowerCase().includes("related") ||
      data.message?.toLowerCase().includes("history"),
      `Expected conflict reason, got: ${JSON.stringify(data)}`
    );
    return res;
  });

  // 6.2 Coach Cannot Access Unassigned Trainee (404 Not Found)
  await testStep("6.2 Coach Cannot Access Unassigned Trainee (404 Not Found)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${unassignedTraineeId}/overview`, {
      headers: coachHeaders,
    });
    assert.strictEqual(res.status, 404, `Expected 404 for unassigned trainee, got ${res.status}`);
    return res;
  });

  // 6.3 Trainee Cannot Confirm Calculation (Coach-Only Operation -> 403 Forbidden)
  await testStep("6.3 Trainee Cannot Confirm Calculation (403 Forbidden)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/calculations/${calculationId}/confirm`, {
      method: "POST",
      headers: traineeHeaders,
    });
    assert.strictEqual(res.status, 403, `Expected 403 Forbidden, got ${res.status}`);
    return res;
  });

  // 6.4 Trainee Cannot Access Other Trainee's Data (404/403 Rejected)
  await testStep("6.4 Trainee Cannot Access Other Trainee's Data (404 Not Found)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      headers: unassignedTraineeHeaders,
    });
    assert.strictEqual(res.status, 404, `Expected 404 for unowned trainee data, got ${res.status}`);
    return res;
  });

  // 6.5 Admin Cannot Create Food Intake (ForbiddenException -> 403 Forbidden)
  await testStep("6.5 Admin Cannot Create Food Intake (403 Forbidden)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        mealNameSnapshot: "Admin Disallowed Meal",
        consumedAtUtc: new Date().toISOString(),
      }),
    });
    assert.strictEqual(res.status, 403, `Expected 403 Forbidden, got ${res.status}`);
    return res;
  });

  console.log("\n=================================================");
  console.log(`FULL SYSTEM INTEGRATION RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runFullSystemTests().catch((err) => {
  console.error("Fatal Test Suite Error:", err);
  process.exit(1);
});
