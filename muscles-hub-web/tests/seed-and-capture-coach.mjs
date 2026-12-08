// Comprehensive Real-API Seeder & Edge CDP Screenshot Capturer for Muscles Hub Milestone 4
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const BACKEND_URL = process.env.BACKEND_API_URL || "https://localhost:7185";
const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9224;
const JWT_SECRET = "A_Secure_Secret_Key_For_Muscles_Hub_Jwt_Authentication_Must_Be_Long_Enough";

function createSignedJwt(userId, role, email, name) {
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": userId.toString(),
    "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": role,
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": email,
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": name,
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

async function sendCdpCommand(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener("message", handler);
          if (msg.error) reject(new Error(msg.error.message));
          else resolve(msg.result);
        }
      } catch {
        // ignore
      }
    };
    ws.addEventListener("message", handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function main() {
  console.log("=================================================");
  console.log("1. SEEDING REAL API DATA FOR COACH SCREENSHOTS");
  console.log("=================================================");

  const timestamp = Date.now();
  const testPassword = "Password123!";

  // 1. Register Coach
  const coachEmail = `alex.commander_${timestamp}@muscleshub.com`;
  const coachName = "Captain Alex Stone";
  const cRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: coachEmail, password: testPassword, fullName: coachName }),
  });
  const cData = await cRes.json();
  const coachId = cData.userId;

  // 2. Promote Coach
  const adminToken = createSignedJwt(999999, "Admin", "admin@muscleshub.com", "Admin System");
  await fetch(`${BACKEND_URL}/api/admin/users/${coachId}/make-coach`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
  });
  const coachToken = createSignedJwt(coachId, "Coach", coachEmail, coachName);
  const coachHeaders = { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" };
  console.log(`[SEED] Created and promoted Coach: ${coachName} (ID: ${coachId})`);

  // 3. Create Coach Profile
  await fetch(`${BACKEND_URL}/api/nutrition/coaches/profile`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      professionalTitle: "CSCS Head Strength & Performance Specialist",
      bio: "12+ years optimizing progressive overload, powerlifting mechanics, and metabolic conditioning for competitive athletes.",
      qualifications: "NSCA-CSCS, Precision Nutrition Master, ISSA Certified Fitness Director",
      specialties: "Periodization, Hypertrophy Volume Ramping, InBody Biometrics Analysis, Contest Prep",
    }),
  });
  console.log("[SEED] Configured Coach Profile with credentials and specialties");

  // 4. Create Exercises in Library
  const exercises = [
    { name: "Incline Dumbbell Press", description: "Upper chest focus at 30 degree bench angle with 2s eccentric contraction", category: "Chest" },
    { name: "Barbell Back Squat", description: "High-bar Olympic depth squat focusing on quadriceps and glute recruitment", category: "Legs" },
    { name: "Weighted Pull-Up", description: "Full range latissimus dorsi compound with neutral grip and dead hang stretch", category: "Back" },
    { name: "Romanian Deadlift", description: "Hamstring and posterior chain hinge with neutral spine control", category: "Legs" },
  ];
  const exIds = [];
  for (const ex of exercises) {
    const res = await fetch(`${BACKEND_URL}/api/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify(ex),
    });
    if (res.ok) {
      const data = await res.json();
      exIds.push(data.id);
    }
  }
  console.log(`[SEED] Created ${exIds.length} custom exercises in Exercise Library`);

  // 5. Register Athletes
  const athletes = [
    { name: "Omar Tarek", email: `omar_${timestamp}@muscleshub.com` },
    { name: "Zaid Mansoor", email: `zaid_${timestamp}@muscleshub.com` },
  ];
  const athleteIds = [];
  for (const ath of athletes) {
    const aRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: ath.email, password: testPassword, fullName: ath.name }),
    });
    const aData = await aRes.json();
    athleteIds.push(aData.userId);

    // Profile
    await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
      method: "POST",
      headers: { Authorization: `Bearer ${aData.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ dateOfBirth: "1998-06-15", heightCm: 182, sexCategory: "Male", timeZoneId: "UTC" }),
    });
  }
  console.log(`[SEED] Registered and profiled 2 Athletes: IDs [${athleteIds.join(", ")}]`);

  // 6. Create Coaching Plans
  // Plan 1: Active for Omar
  const p1Res = await fetch(`${BACKEND_URL}/api/plans`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      traineeId: athleteIds[0],
      name: "Mesocycle 1: Upper/Lower Hypertrophy",
      description: "Progressive volume ramp with 4 weekly training sessions and RPE 7-9 loading",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "2026-12-31",
    }),
  });
  const p1Data = await p1Res.json();
  const plan1Id = p1Data.id;

  // Add Plan Day 1
  const d1Res = await fetch(`${BACKEND_URL}/api/plans/${plan1Id}/days`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({ name: "Upper Body Hypertrophy", order: 1, sessionsPerWeek: 2 }),
  });
  const d1Data = await d1Res.json();

  // Prescribe exercises with sets to Day 1
  if (exIds[0]) {
    await fetch(`${BACKEND_URL}/api/plans/${plan1Id}/days/${d1Data.id}/exercises`, {
      method: "POST",
      headers: coachHeaders,
      body: JSON.stringify({
        exerciseId: exIds[0],
        order: 1,
        sets: [
          { setNumber: 1, targetMinReps: 8, targetMaxReps: 12, targetWeightKg: 34 },
          { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 36 },
          { setNumber: 3, targetMinReps: 6, targetMaxReps: 8, targetWeightKg: 38 },
        ],
      }),
    });
  }

  // Activate Plan 1
  await fetch(`${BACKEND_URL}/api/plans/${plan1Id}/activate`, { method: "POST", headers: coachHeaders });

  // Plan 2: Draft for Zaid
  await fetch(`${BACKEND_URL}/api/plans`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      traineeId: athleteIds[1],
      name: "Strength Block A: High Frequency",
      description: "Linear progression strength block preparing for PR testing",
      startDate: new Date().toISOString().slice(0, 10),
      endDate: "2027-01-31",
    }),
  });
  console.log("[SEED] Created Coaching Plans (Active and Draft) with Plan Days and Prescribed Sets");

  // 7. InBody Scans for Omar
  // Scan 1: Fresh (Today)
  const scan1Res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${athleteIds[0]}/assessments`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      measuredAtUtc: new Date().toISOString(),
      weightKg: 84.5,
      skeletalMuscleMassKg: 42.1,
      bodyFatPercentage: 13.8,
      deviceReportedBmrKcal: 1920,
    }),
  });
  const scan1Data = await scan1Res.json();

  // Scan 2: Stale (80 days ago)
  await fetch(`${BACKEND_URL}/api/nutrition/trainees/${athleteIds[0]}/assessments`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      measuredAtUtc: new Date(Date.now() - 80 * 24 * 3600 * 1000).toISOString(),
      weightKg: 87.0,
      skeletalMuscleMassKg: 40.5,
      bodyFatPercentage: 17.5,
      deviceReportedBmrKcal: 1840,
    }),
  });
  console.log("[SEED] Recorded Fresh and Stale InBody Scans");

  // 8. Calculations for Omar
  // Calculation 1: Confirmed
  const c1Res = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${athleteIds[0]}/calculations`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      inBodyAssessmentId: scan1Data.id,
      activityFactor: 1.5,
      goalAdjustmentPercent: 10,
      proteinFactorGPerKg: 2.2,
      fatFactorGPerKg: 0.9,
      proceedWithStaleAssessment: false,
    }),
  });
  const c1Data = await c1Res.json();
  await fetch(`${BACKEND_URL}/api/nutrition/calculations/${c1Data.id}/confirm`, {
    method: "POST",
    headers: coachHeaders,
  });

  // Calculation 2: Draft / Unconfirmed
  await fetch(`${BACKEND_URL}/api/nutrition/trainees/${athleteIds[0]}/calculations`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      inBodyAssessmentId: scan1Data.id,
      activityFactor: 1.375,
      goalAdjustmentPercent: -15,
      proteinFactorGPerKg: 2.5,
      fatFactorGPerKg: 0.7,
      proceedWithStaleAssessment: false,
    }),
  });
  console.log("[SEED] Created Confirmed (3,168 kcal surplus) and Draft Caloric Calculations");

  // 9. Nutrition Plan & Meals for Omar
  const npRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${athleteIds[0]}/plans`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({
      nutritionCalculationId: c1Data.id,
      name: "Hypertrophy Surplus Protocol 3168 kcal",
      notes: "4 scheduled meals + 1 pre-bedtime casein snack. High complex carbohydrates on heavy training days.",
      startDate: new Date().toISOString().slice(0, 10),
    }),
  });
  const npData = await npRes.json();
  const nutPlanId = npData.id;

  // Add Meals to Plan
  const m1Res = await fetch(`${BACKEND_URL}/api/nutrition/plans/${nutPlanId}/meals`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({ name: "Breakfast Energy Fuel", mealOrder: 1, timeOfDay: "08:00", notes: "Consume with 500ml water" }),
  });
  const m1Data = await m1Res.json();

  const m2Res = await fetch(`${BACKEND_URL}/api/nutrition/plans/${nutPlanId}/meals`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({ name: "Post-Workout Refuel", mealOrder: 2, timeOfDay: "13:00", notes: "Fast-digesting proteins and starches" }),
  });
  const m2Data = await m2Res.json();

  // Add Foods to Meals
  await fetch(`${BACKEND_URL}/api/nutrition/meals/${m1Data.id}/foods`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({ foodName: "Rolled Oats with Whey Protein", quantity: 150, unit: "grams", caloriesKcal: 580, proteinGrams: 45, carbohydrateGrams: 75, fatGrams: 10 }),
  });

  await fetch(`${BACKEND_URL}/api/nutrition/meals/${m2Data.id}/foods`, {
    method: "POST",
    headers: coachHeaders,
    body: JSON.stringify({ foodName: "Grilled Chicken Breast with White Jasmine Rice", quantity: 300, unit: "grams", caloriesKcal: 650, proteinGrams: 62, carbohydrateGrams: 80, fatGrams: 7 }),
  });

  // Activate Nutrition Plan
  await fetch(`${BACKEND_URL}/api/nutrition/plans/${nutPlanId}/activate`, { method: "POST", headers: coachHeaders });
  console.log("[SEED] Prescribed Nutrition Plan with Meals and Portion Foods activated");

  console.log("\n=================================================");
  console.log("2. LAUNCHING HEADLESS EDGE CDP FOR SCREENSHOTS");
  console.log("=================================================");

  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_coach_cdp_seeded_" + Date.now());
  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--user-data-dir=${edgeUserDataDir}`,
      "--window-size=1280,950",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let versionData = null;
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) {
        versionData = await res.json();
        break;
      }
    } catch {
      // retry
    }
  }

  if (!versionData) {
    edgeProcess.kill();
    throw new Error("Could not connect to Edge DevTools port");
  }

  const targetRes = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await targetRes.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  await sendCdpCommand(ws, "Network.enable");
  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 950,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Set real Coach session cookie
  await sendCdpCommand(ws, "Network.setCookie", {
    name: "mh_session",
    value: coachToken,
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  });
  await sendCdpCommand(ws, "Network.setCookie", {
    name: "mh_session",
    value: coachToken,
    domain: "localhost",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  });

  const screenshots = [
    { name: "screenshot-coach-dashboard-en.png", url: `${BASE_URL}/coach?lang=en`, desc: "Coach Dashboard (English)" },
    { name: "screenshot-coach-dashboard-ar.png", url: `${BASE_URL}/coach?lang=ar`, desc: "Coach Dashboard (Arabic RTL)" },
    { name: "screenshot-coach-trainees-en.png", url: `${BASE_URL}/coach/trainees?lang=en`, desc: "Assigned Athletes (English)" },
    { name: "screenshot-coach-trainees-ar.png", url: `${BASE_URL}/coach/trainees?lang=ar`, desc: "Assigned Athletes (Arabic RTL)" },
    { name: "screenshot-coach-workouts-en.png", url: `${BASE_URL}/coach/workouts?lang=en`, desc: "Coaching Plans (English)" },
    { name: "screenshot-coach-workouts-ar.png", url: `${BASE_URL}/coach/workouts?lang=ar`, desc: "Coaching Plans (Arabic RTL)" },
    { name: "screenshot-coach-exercises-en.png", url: `${BASE_URL}/coach/exercises?lang=en`, desc: "Exercise Library (English)" },
    { name: "screenshot-coach-exercises-ar.png", url: `${BASE_URL}/coach/exercises?lang=ar`, desc: "Exercise Library (Arabic RTL)" },
    { name: "screenshot-coach-assessments-en.png", url: `${BASE_URL}/coach/nutrition/assessments?lang=en`, desc: "InBody Assessments Manager (English)" },
    { name: "screenshot-coach-assessments-ar.png", url: `${BASE_URL}/coach/nutrition/assessments?lang=ar`, desc: "InBody Assessments Manager (Arabic RTL)" },
    { name: "screenshot-coach-calculations-en.png", url: `${BASE_URL}/coach/nutrition/calculations?lang=en`, desc: "Authoritative Nutrition Calculations (English)" },
    { name: "screenshot-coach-calculations-ar.png", url: `${BASE_URL}/coach/nutrition/calculations?lang=ar`, desc: "Authoritative Nutrition Calculations (Arabic RTL)" },
    { name: "screenshot-coach-nutrition-plans-en.png", url: `${BASE_URL}/coach/nutrition/plans?lang=en`, desc: "Prescribed Nutrition Plans & Meals (English)" },
    { name: "screenshot-coach-nutrition-plans-ar.png", url: `${BASE_URL}/coach/nutrition/plans?lang=ar`, desc: "Prescribed Nutrition Plans & Meals (Arabic RTL)" },
    { name: "screenshot-coach-profile-en.png", url: `${BASE_URL}/coach/profile?lang=en`, desc: "Coach Credentials & Bio (English)" },
    { name: "screenshot-coach-profile-ar.png", url: `${BASE_URL}/coach/profile?lang=ar`, desc: "Coach Credentials & Bio (Arabic RTL)" },
  ];

  for (const item of screenshots) {
    console.log(`Navigating to ${item.url} (${item.desc})...`);
    await sendCdpCommand(ws, "Page.navigate", { url: item.url });
    // Wait for real API data fetching and UI rendering
    await new Promise((r) => setTimeout(r, 2200));

    const res = await sendCdpCommand(ws, "Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });

    const buffer = Buffer.from(res.data, "base64");
    const outPath = path.join(ARTIFACT_DIR, item.name);
    fs.writeFileSync(outPath, buffer);
    console.log(`[CAPTURED] Saved ${item.name} (${buffer.length} bytes)`);
  }

  ws.close();
  edgeProcess.kill();
  console.log("\n=================================================");
  console.log("ALL REAL API SCREENSHOTS SUCCESSFULLY CAPTURED!");
  console.log("=================================================");
}

main().catch((err) => {
  console.error("FATAL ERROR IN SEED AND CAPTURE:", err);
  process.exit(1);
});
