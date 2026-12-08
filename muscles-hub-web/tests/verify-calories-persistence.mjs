// Verification script for Item 1: Optional Calories Persistence Verification
// Tests whether the existing backend preserves omitted vs explicit 0 calories across API requests.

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

async function verifyPersistence() {
  console.log("===============================================================");
  console.log("   FOOD INTAKE CALORIES PERSISTENCE VERIFICATION TEST          ");
  console.log(`   Target Backend: ${BACKEND_URL}`);
  console.log("===============================================================");

  const timestamp = Date.now();
  const email = `trainee_cal_test_${timestamp}@muscleshub.com`;

  // 1. Register Trainee
  console.log("\n1. Registering fresh Trainee...");
  const regRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Password123!", fullName: "Persistence Athlete" }),
  });
  const regData = await regRes.json();
  const traineeId = regData.userId;
  const token = createSignedJwt(traineeId, "Trainee", email);
  console.log(`Trainee registered with ID: ${traineeId}`);

  // Create Trainee Profile
  await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ dateOfBirth: "1995-01-01", heightCm: 175, sexCategory: "Male", timeZoneId: "UTC" }),
  });

  // 2. Create Intake Meal
  console.log("\n2. Creating Intake Meal...");
  const mealRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mealNameSnapshot: "Test Meal", consumedAtUtc: new Date().toISOString() }),
  });
  const meal = await mealRes.json();
  const mealId = meal.id;
  console.log(`Created meal with ID: ${mealId}`);

  // 3. Log Food 1: Explicit 0 calories (e.g. Black Coffee / Water or generic item with 0)
  console.log("\n3. Logging Food 1 with EXPLICIT calories: 0...");
  const food1Payload = {
    foodNameSnapshot: "Pure Black Coffee",
    quantity: 250,
    unit: "ml",
    calories: 0,
    proteinGrams: 0,
    carbohydrateGrams: 0,
    fatGrams: 0,
  };
  const food1Res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(food1Payload),
  });
  const food1Data = await food1Res.json();
  console.log("POST Response for Food 1 (Explicit 0):", food1Data);

  // 4. Log Food 2: OMITTED calories (field left blank, omitted from JSON payload)
  console.log("\n4. Logging Food 2 with OMITTED calories (field left blank in UI)...");
  const food2Payload = {
    foodNameSnapshot: "Handmade Stew with Meat & Veggies",
    quantity: 1,
    unit: "bowl",
    // calories, protein, carbs, fat completely omitted
  };
  const food2Res = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(food2Payload),
  });
  const food2Data = await food2Res.json();
  console.log("POST Response for Food 2 (Omitted calories):", food2Data);

  // 5. Fetch back from backend (Simulating full page reload / re-login / re-query)
  console.log("\n5. Simulating page refresh / re-fetching all intake meals from backend...");
  const getRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const allMeals = await getRes.json();
  const fetchedMeal = allMeals.find((m) => m.id === mealId);
  console.log("Re-fetched Meal Foods from Database:");
  console.log(JSON.stringify(fetchedMeal.foods, null, 2));

  // 6. Compare fields
  const fetchedFood1 = fetchedMeal.foods.find((f) => f.id === food1Data.id);
  const fetchedFood2 = fetchedMeal.foods.find((f) => f.id === food2Data.id);

  console.log("\n--- PERSISTENCE ANALYSIS ---");
  console.log(`Food 1 (Explicit 0): calories returned = ${fetchedFood1.calories} (Type: ${typeof fetchedFood1.calories})`);
  console.log(`Food 2 (Omitted):    calories returned = ${fetchedFood2.calories} (Type: ${typeof fetchedFood2.calories})`);
  console.log("Does the backend return identical calories (0) for both?", fetchedFood1.calories === fetchedFood2.calories);

  // Check if any metadata property exists on the backend response
  const foodKeys = Object.keys(fetchedFood2);
  console.log("Available keys on FoodIntakeLogResponseDto:", foodKeys);
}

verifyPersistence().catch((e) => console.error("Error:", e));
