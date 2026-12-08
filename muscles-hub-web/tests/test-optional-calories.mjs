import crypto from "node:crypto";
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const BACKEND_URL = "https://localhost:7185";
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

async function run() {
  const reg = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: `t_${Date.now()}@test.com`, password: "Password123!", fullName: "Test Athlete" }),
  });
  console.log("Register:", reg.status);
  const u = await reg.json();
  const token = createSignedJwt(u.userId, "Trainee", u.email);

  const m = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${u.userId}/intake-meals`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mealNameSnapshot: "Lunch", consumedAtUtc: new Date().toISOString() }),
  });
  console.log("Create Meal status:", m.status);
  const meal = await m.json();
  console.log("Created Meal:", meal);

  // Test 1: food without calories
  const f1 = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ foodNameSnapshot: "Fresh Green Apple", quantity: 1, unit: "piece" }),
  });
  console.log("Food without calories HTTP status:", f1.status);
  const f1Text = await f1.text();
  console.log("Food without calories response body:", f1Text);

  // Test 2: food with calories explicitly provided
  const f2 = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ foodNameSnapshot: "Grilled Chicken", quantity: 200, unit: "grams", calories: 330, proteinGrams: 62, carbohydrateGrams: 0, fatGrams: 7 }),
  });
  console.log("Food with calories HTTP status:", f2.status);
  const f2Text = await f2.text();
  console.log("Food with calories response body:", f2Text);

  // Read back meal
  const readRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${u.userId}/intake-meals`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const readData = await readRes.json();
  console.log("Read back intake meals:", JSON.stringify(readData, null, 2));
}

run().catch(console.error);
