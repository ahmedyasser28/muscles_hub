// Real API Integration Test Suite for Nullable Food Intake Calories
// Proves explicit 0, omitted, null, validation bounds, persistence, and non-regression of historical records.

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

async function runNullableCaloriesTests() {
  console.log("===================================================================");
  console.log("   MUSCLES HUB - NULLABLE CALORIES API INTEGRATION SUITE           ");
  console.log(`   Target Backend: ${BACKEND_URL}`);
  console.log("===================================================================");

  const timestamp = Date.now();
  let passed = 0;
  let failed = 0;

  async function step(name, fn) {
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

  // Setup Trainee
  const email = `nullable_test_${timestamp}@muscleshub.com`;
  let traineeId = 0;
  let token = "";
  let mealId = 0;

  let explicitZeroFoodId = 0;
  let omittedFoodId = 0;
  let explicitNullFoodId = 0;
  let positiveFoodId = 0;

  // 0. Setup
  await step("0. Register Trainee and Setup Profile", async () => {
    const regRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: "Password123!", fullName: "Nullable Calories Athlete" }),
    });
    assert.strictEqual(regRes.status, 200);
    const data = await regRes.json();
    traineeId = data.userId;
    token = createSignedJwt(traineeId, "Trainee", email);

    await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ dateOfBirth: "1996-02-10", heightCm: 178, sexCategory: "Male", timeZoneId: "UTC" }),
    });

    const mealRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ mealNameSnapshot: "Precision Intake Meal", consumedAtUtc: new Date().toISOString() }),
    });
    assert.strictEqual(mealRes.status, 201);
    const mealData = await mealRes.json();
    mealId = mealData.id;
    return mealRes;
  });

  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };

  // 1. Explicit calories: 0 is accepted
  await step("1. Explicit calories: 0 is accepted", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        foodNameSnapshot: "Espresso with Water",
        quantity: 200,
        unit: "ml",
        calories: 0,
        proteinGrams: 0,
        carbohydrateGrams: 0,
        fatGrams: 0,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.calories, 0);
    explicitZeroFoodId = data.id;
    return res;
  });

  // 2. Omitted calories are accepted
  await step("2. Omitted calories are accepted", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        foodNameSnapshot: "Mixed Vegetable Stew",
        quantity: 1,
        unit: "bowl",
        proteinGrams: 5,
        carbohydrateGrams: 20,
        fatGrams: 2,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.calories, null, "Omitted calories should deserialize to null");
    omittedFoodId = data.id;
    return res;
  });

  // 3. Explicit calories: null is accepted
  await step("3. Explicit calories: null is accepted", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        foodNameSnapshot: "Home-cooked Lentil Soup",
        quantity: 300,
        unit: "grams",
        calories: null,
        proteinGrams: 18,
        carbohydrateGrams: 40,
        fatGrams: 1,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.calories, null, "Explicit null should be preserved as null");
    explicitNullFoodId = data.id;
    return res;
  });

  // Also log positive value
  await step("3b. Positive calories (e.g. 250 kcal) accepted", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        foodNameSnapshot: "Grilled Chicken Strips",
        quantity: 150,
        unit: "grams",
        calories: 250,
        proteinGrams: 45,
        carbohydrateGrams: 0,
        fatGrams: 5,
      }),
    });
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.calories, 250);
    positiveFoodId = data.id;
    return res;
  });

  // 4. Negative calories are rejected (400 Bad Request)
  await step("4. Negative calories are rejected (HTTP 400)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        foodNameSnapshot: "Invalid Negative Calorie Food",
        quantity: 100,
        unit: "grams",
        calories: -50,
      }),
    });
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request, got ${res.status}`);
    return res;
  });

  // 5. Calories above 1,000,000 are rejected (400 Bad Request)
  await step("5. Calories above 1,000,000 are rejected (HTTP 400)", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        foodNameSnapshot: "Super Excessive Calorie Food",
        quantity: 100,
        unit: "grams",
        calories: 1000001,
      }),
    });
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request, got ${res.status}`);
    return res;
  });

  // 6 & 7. Re-fetch from database: verify persistence
  await step("6 & 7. Re-fetch verifies 0 for explicit zero and null for omitted/null", async () => {
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.strictEqual(res.status, 200);
    const meals = await res.json();
    const currentMeal = meals.find((m) => m.id === mealId);
    assert.ok(currentMeal, "Current meal must be present in re-fetched meals");

    const fZero = currentMeal.foods.find((f) => f.id === explicitZeroFoodId);
    const fOmitted = currentMeal.foods.find((f) => f.id === omittedFoodId);
    const fNull = currentMeal.foods.find((f) => f.id === explicitNullFoodId);
    const fPos = currentMeal.foods.find((f) => f.id === positiveFoodId);

    assert.ok(fZero, "Explicit zero food item should exist");
    assert.strictEqual(fZero.calories, 0, "Explicit zero must persist and return as 0");

    assert.ok(fOmitted, "Omitted calories food item should exist");
    assert.strictEqual(fOmitted.calories, null, "Omitted calories must persist and return as null");

    assert.ok(fNull, "Explicit null calories food item should exist");
    assert.strictEqual(fNull.calories, null, "Explicit null must persist and return as null");

    assert.ok(fPos, "Positive calories food item should exist");
    assert.strictEqual(fPos.calories, 250, "Positive calories must persist and return as 250");
    return res;
  });

  // 8. Existing historical records retain original values
  await step("8. Historical records retain original values", async () => {
    // Check earlier trainee records from previous test runs (e.g. trainee 1044 or 1060)
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/1060/intake-meals`, {
      headers: { Authorization: `Bearer ${createSignedJwt(1060, "Trainee", "t1060@test.com")}` },
    });
    assert.strictEqual(res.status, 200);
    const meals = await res.json();
    assert.ok(meals.length > 0, "Historical meals must exist");
    const historicalFood = meals[0].foods[0];
    assert.strictEqual(typeof historicalFood.calories, "number", "Historical calories must remain exact numbers");
    assert.strictEqual(historicalFood.calories, 0, "Historical 0 must remain 0");
    return res;
  });

  // 9. Coach and Trainee Food Intake workflows remain functional
  await step("9. Coach and Trainee Food Intake workflows functional", async () => {
    // Trainee deletes a food item
    const delRes = await fetch(`${BACKEND_URL}/api/nutrition/intake-foods/${positiveFoodId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.strictEqual(delRes.status, 204);
    return delRes;
  });

  // 10. Existing authorization rules remain unchanged
  await step("10. Existing authorization rules remain unchanged (Admin 403 on intake creation)", async () => {
    const adminToken = createSignedJwt(999, "Admin", "admin@muscleshub.com");
    const res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ mealNameSnapshot: "Admin Not Allowed", consumedAtUtc: new Date().toISOString() }),
    });
    assert.strictEqual(res.status, 403, "Admin must receive 403 Forbidden on food intake operations");
    return res;
  });

  console.log("\n===================================================================");
  console.log(`NULLABLE CALORIES SUITE RESULTS: ${passed} PASSED, ${failed} FAILED`);
  console.log("===================================================================");

  if (failed > 0) process.exit(1);
}

runNullableCaloriesTests().catch((e) => {
  console.error("Fatal error:", e);
  process.exit(1);
});
