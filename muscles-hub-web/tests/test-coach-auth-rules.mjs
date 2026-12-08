// Test Coach-Trainee Authorization Rules under Non-Active and Expired CoachingPlan states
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

async function verifyAuthRules() {
  console.log("==================================================================");
  console.log("VERIFYING COACH-TRAINEE NUTRITION AUTHORIZATION UNDER NON-ACTIVE STATES");
  console.log("==================================================================");

  const timestamp = Date.now();
  const testPassword = "Password123!";

  // 1. Create Coach
  const coachEmail = `coach_auth_${timestamp}@muscleshub.com`;
  const coachRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: coachEmail, password: testPassword, fullName: "Coach Auth Verifier" }),
  });
  const coachData = await coachRes.json();
  const coachId = coachData.userId;

  // Promote to Coach via Admin
  const adminToken = createSignedJwt(999999, "Admin", "admin@muscleshub.com");
  await fetch(`${BACKEND_URL}/api/admin/users/${coachId}/make-coach`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
  });
  const coachToken = createSignedJwt(coachId, "Coach", coachEmail);
  const coachHeaders = { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" };

  // SCENARIO A: Trainee with DRAFT CoachingPlan (Status == 0)
  console.log("\n--- SCENARIO A: DRAFT CoachingPlan (Status == 0, un-activated) ---");
  const traineeEmailA = `athlete_draft_${timestamp}@muscleshub.com`;
  const tResA = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: traineeEmailA, password: testPassword, fullName: "Draft Athlete" }),
  });
  const traineeDataA = await tResA.json();
  const traineeIdA = traineeDataA.userId;

  // Create Draft Coaching Plan (Status == 0 by default)
  const planResA = await fetch(`${BACKEND_URL}/api/plans`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      traineeId: traineeIdA,
      name: "Draft Unactivated Plan",
      description: "Draft plan without activation",
      startDate: "2026-11-01",
      endDate: "2026-12-01",
    }),
  });
  const planDataA = await planResA.json();
  assert.strictEqual(planDataA.status, 0, "Plan must be Draft (0)");

  // Verify Coach can record InBody Scan for trainee with Draft plan
  const scanResA = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeIdA}/assessments`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      measuredAtUtc: new Date().toISOString(),
      weightKg: 80.0,
      skeletalMuscleMassKg: 38.0,
      bodyFatPercentage: 15.0,
      deviceReportedBmrKcal: 1750,
    }),
  });
  console.log(`Record InBody scan under Draft plan: HTTP ${scanResA.status}`);
  assert.strictEqual(scanResA.status, 201, "Expected 201 Created under Draft plan");

  // Verify Coach can read assessments for trainee with Draft plan
  const getAssessA = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeIdA}/assessments`, {
    headers: coachHeaders,
  });
  console.log(`Read InBody assessments under Draft plan: HTTP ${getAssessA.status}`);
  assert.strictEqual(getAssessA.status, 200, "Expected 200 OK under Draft plan");

  // SCENARIO B: Trainee with CANCELLED CoachingPlan (Status == 3)
  console.log("\n--- SCENARIO B: CANCELLED CoachingPlan (Status == 3) ---");
  const traineeEmailB = `athlete_cancel_${timestamp}@muscleshub.com`;
  const tResB = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: traineeEmailB, password: testPassword, fullName: "Cancelled Plan Athlete" }),
  });
  const traineeDataB = await tResB.json();
  const traineeIdB = traineeDataB.userId;

  // Create Plan and Cancel it
  const planResB = await fetch(`${BACKEND_URL}/api/plans`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      traineeId: traineeIdB,
      name: "Cancelled Plan",
      description: "Plan to be cancelled",
      startDate: "2026-11-01",
      endDate: "2026-12-01",
    }),
  });
  const planDataB = await planResB.json();
  // Cancel plan
  const cancelRes = await fetch(`${BACKEND_URL}/api/plans/${planDataB.id}/cancel`, {
    method: "POST",
    headers: coachHeaders,
  });
  console.log(`Cancel CoachingPlan: HTTP ${cancelRes.status}`);

  // Verify Coach can record InBody Scan for trainee with Cancelled plan
  const scanResB = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeIdB}/assessments`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      measuredAtUtc: new Date().toISOString(),
      weightKg: 78.5,
      skeletalMuscleMassKg: 36.5,
      bodyFatPercentage: 17.0,
      deviceReportedBmrKcal: 1700,
    }),
  });
  console.log(`Record InBody scan under Cancelled plan: HTTP ${scanResB.status}`);
  assert.strictEqual(scanResB.status, 201, "Expected 201 Created under Cancelled plan");

  // SCENARIO C: Trainee with EXPIRED CoachingPlan (Dates completely in the past)
  console.log("\n--- SCENARIO C: EXPIRED CoachingPlan (Historical dates: 2024-01-01 -> 2024-03-01) ---");
  const traineeEmailC = `athlete_expired_${timestamp}@muscleshub.com`;
  const tResC = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: traineeEmailC, password: testPassword, fullName: "Expired Athlete" }),
  });
  const traineeDataC = await tResC.json();
  const traineeIdC = traineeDataC.userId;

  // Create Past Expired Coaching Plan
  const planResC = await fetch(`${BACKEND_URL}/api/plans`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      traineeId: traineeIdC,
      name: "Historical Expired Plan",
      description: "Coaching block completed last year",
      startDate: "2024-01-01",
      endDate: "2024-03-01",
    }),
  });
  const planDataC = await planResC.json();
  console.log(`Expired plan created: ${planDataC.startDate} -> ${planDataC.endDate}`);

  // Verify Coach can record InBody Scan for trainee with Expired plan
  const scanResC = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeIdC}/assessments`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      measuredAtUtc: new Date().toISOString(),
      weightKg: 85.0,
      skeletalMuscleMassKg: 41.0,
      bodyFatPercentage: 14.0,
      deviceReportedBmrKcal: 1900,
    }),
  });
  console.log(`Record InBody scan under Expired plan: HTTP ${scanResC.status}`);
  assert.strictEqual(scanResC.status, 201, "Expected 201 Created under Expired plan");

  // Verify Coach can calculate nutrition for trainee with Expired plan
  const scanDataC = await scanResC.json();
  const calcResC = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeIdC}/calculations`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      inBodyAssessmentId: scanDataC.id,
      activityFactor: 1.5,
      goalAdjustmentPercent: 10,
      proteinFactorGPerKg: 2.0,
      fatFactorGPerKg: 0.8,
      proceedWithStaleAssessment: false,
    }),
  });
  console.log(`Calculate nutrition under Expired plan: HTTP ${calcResC.status}`);
  assert.strictEqual(calcResC.status, 201, "Expected 201 Created under Expired plan");

  console.log("\n==================================================================");
  console.log("ALL NON-ACTIVE / EXPIRED COACHING PLAN AUTHORIZATION TESTS PASSED!");
  console.log("==================================================================");
}

verifyAuthRules().catch((err) => {
  console.error("FATAL AUTH VERIFICATION FAILURE:", err);
  process.exit(1);
});
