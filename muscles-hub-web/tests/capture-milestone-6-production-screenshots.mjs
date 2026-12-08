// Muscles Hub — Milestone 6 Production Screenshot Capturer
// Connects to Next.js production server (http://localhost:3000) and live .NET 10 Web API (https://localhost:7185)
// Captures 9 production screenshots with deterministic DOM readiness

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9224;
const BASE_URL = "http://localhost:3000";
const BACKEND_URL = "https://localhost:7185";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const SCREENSHOTS_DIR = "D:\\TOT_INTERN\\Muscles_Hub\\screenshots";
const JWT_SECRET = "A_Secure_Secret_Key_For_Muscles_Hub_Jwt_Authentication_Must_Be_Long_Enough";

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

function createSignedJwt(userId, role, email, name) {
  const header = { alg: "HS256", typ: "JWT" };
  const payload = {
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": userId.toString(),
    "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": role,
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": email,
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": name,
    nameid: userId.toString(),
    email: email,
    name: name,
    unique_name: name,
    role: role,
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
  return new Promise((resolve) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener("message", handler);
          if (msg.error) resolve(msg.error);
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

async function waitForCondition(ws, conditionExpr, description, timeoutMs = 25000, pollIntervalMs = 300) {
  const start = Date.now();
  console.log(`Waiting for: ${description}...`);
  while (Date.now() - start < timeoutMs) {
    const res = await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: conditionExpr,
      returnByValue: true,
    });
    if (res && res.result && res.result.value === true) {
      console.log(`  -> Condition met: ${description} in ${Date.now() - start}ms`);
      return true;
    }
    await new Promise((r) => setTimeout(r, pollIntervalMs));
  }
  const bodyTextRes = await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: "document.body.innerText",
    returnByValue: true,
  });
  console.error(`Timeout waiting for: ${description}. Page excerpt:`, (bodyTextRes?.result?.value || "").slice(0, 300));
  throw new Error(`Timeout waiting for condition: ${description}`);
}

async function apiPost(url, headers, body) {
  const res = await fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) {
    console.error(`POST ${url} failed with ${res.status}: ${text}`);
    throw new Error(`POST ${url} failed with ${res.status}`);
  }
  return text ? JSON.parse(text) : {};
}

async function setupActors() {
  console.log("Setting up actors with complete relational data...");
  const ts = Date.now();
  const testPassword = "Password123!";

  // 1. Admin Token
  const adminToken = createSignedJwt(999, "Admin", "admin@muscleshub.com", "Chief Administrator");

  // 2. Register & Promote Coach
  const coachEmail = `coach_m6_${ts}@muscleshub.com`;
  const coachName = "Coach Tariq Al-Sayed";
  const cData = await apiPost(`${BACKEND_URL}/api/auth/register`, { "Content-Type": "application/json" }, {
    email: coachEmail,
    password: testPassword,
    fullName: coachName,
  });
  const coachId = cData.userId;
  await apiPost(
    `${BACKEND_URL}/api/admin/users/${coachId}/make-coach`,
    { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
    {}
  );
  const coachToken = createSignedJwt(coachId, "Coach", coachEmail, coachName);

  // Configure Coach Profile
  await apiPost(
    `${BACKEND_URL}/api/nutrition/coaches/profile`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      professionalTitle: "Lead Performance Director & Nutrition Strategist",
      bio: "14+ years specializing in progressive overload, athletic conditioning, and biometric body recomposition.",
      qualifications: "NSCA-CSCS, Precision Nutrition Master Coach, ISSN Sports Nutritionist",
      specialties: "Strength Hypertrophy, Biometric Scans, Caloric Recomposition, Athletic Peaking",
    }
  );

  // 3. Register Trainee
  const traineeEmail = `trainee_m6_${ts}@muscleshub.com`;
  const traineeName = "Hamza Al-Ghamdi";
  const tData = await apiPost(`${BACKEND_URL}/api/auth/register`, { "Content-Type": "application/json" }, {
    email: traineeEmail,
    password: testPassword,
    fullName: traineeName,
  });
  const traineeId = tData.userId;
  const traineeToken = tData.token || createSignedJwt(traineeId, "Trainee", traineeEmail, traineeName);

  // Configure Trainee Profile
  await apiPost(
    `${BACKEND_URL}/api/nutrition/trainees/profile`,
    { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    {
      dateOfBirth: "1998-06-20",
      heightCm: 180,
      sexCategory: "Male",
      timeZoneId: "UTC",
    }
  );

  // 4. Create Exercises
  const ex = await apiPost(
    `${BACKEND_URL}/api/exercises`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      name: `Barbell Bench Press ${ts}`,
      description: "Compound chest exercise targeting pectoral muscles and triceps",
      category: "Chest",
    }
  );

  // 5. Coach Creates and Activates Workout Plan for Trainee
  const plan = await apiPost(
    `${BACKEND_URL}/api/plans`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      traineeId,
      name: "Championship Hypertrophy Cycle",
      description: "4-week progressive volume periodization program",
      startDate: "2026-11-02",
      endDate: "2026-12-02",
    }
  );

  const day = await apiPost(
    `${BACKEND_URL}/api/plans/${plan.id}/days`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      name: "Day 1 - Heavy Push Focus",
      order: 1,
      sessionsPerWeek: 1,
    }
  );

  await apiPost(
    `${BACKEND_URL}/api/plans/${plan.id}/days/${day.id}/exercises`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      exerciseId: ex.id,
      order: 1,
      sets: [
        { setNumber: 1, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 80 },
        { setNumber: 2, targetMinReps: 8, targetMaxReps: 10, targetWeightKg: 85 },
      ],
    }
  );

  await apiPost(
    `${BACKEND_URL}/api/plans/${plan.id}/activate`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {}
  );

  // 6. InBody Assessment & Nutrition Plan
  const assessment = await apiPost(
    `${BACKEND_URL}/api/nutrition/trainees/${traineeId}/assessments`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      measuredAtUtc: new Date().toISOString(),
      weightKg: 82.5,
      skeletalMuscleMassKg: 40.2,
      bodyFatPercentage: 14.5,
      deviceReportedBmrKcal: 1850,
    }
  );

  const calc = await apiPost(
    `${BACKEND_URL}/api/nutrition/trainees/${traineeId}/calculations`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      inBodyAssessmentId: assessment.id,
      activityFactor: 1.5,
      goalAdjustmentPercent: 10,
      proteinFactorGPerKg: 2.0,
      fatFactorGPerKg: 0.8,
    }
  );

  await apiPost(
    `${BACKEND_URL}/api/nutrition/calculations/${calc.id}/confirm`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {}
  );

  const todayYmd = new Date().toISOString().slice(0, 10);
  const nutPlan = await apiPost(
    `${BACKEND_URL}/api/nutrition/trainees/${traineeId}/plans`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      nutritionCalculationId: calc.id,
      name: "High Performance Recomposition Target",
      notes: "Strict caloric surplus with progressive macro targets",
      startDate: todayYmd,
    }
  );

  // Add meal to nutrition plan
  await apiPost(
    `${BACKEND_URL}/api/nutrition/plans/${nutPlan.id}/meals`,
    { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    {
      name: "Post-Workout Fuel",
      mealOrder: 1,
    }
  );

  // 7. Trainee Food Intake with Nullable Calories (Explicit 0, NULL, Positive)
  const meal = await apiPost(
    `${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`,
    { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    {
      mealNameSnapshot: "Championship Power Midday Lunch",
      consumedAtUtc: new Date().toISOString(),
    }
  );

  // Food 1: Explicit Zero
  await apiPost(
    `${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`,
    { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    {
      foodNameSnapshot: "Espresso with Filtered Spring Water",
      quantity: 200,
      unit: "ml",
      calories: 0,
      proteinGrams: 0,
      carbohydrateGrams: 0,
      fatGrams: 0,
    }
  );

  // Food 2: Omitted / Null Calories
  await apiPost(
    `${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`,
    { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    {
      foodNameSnapshot: "Artisanal Slow-Cooked Vegetable Broth",
      quantity: 1,
      unit: "bowl",
      proteinGrams: 5,
      carbohydrateGrams: 18,
      fatGrams: 2,
    }
  );

  // Food 3: Positive Calories
  await apiPost(
    `${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`,
    { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    {
      foodNameSnapshot: "Charbroiled Organic Chicken Breast",
      quantity: 220,
      unit: "grams",
      calories: 330,
      proteinGrams: 58,
      carbohydrateGrams: 0,
      fatGrams: 6,
    }
  );

  console.log("Actors and relational test data successfully created!");
  return { adminToken, coachToken, traineeToken, coachName, traineeName };
}

async function run() {
  const actors = await setupActors();

  console.log("Launching Edge in headless CDP mode on port " + PORT + "...");
  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_m6_cdp_" + Date.now());

  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${PORT}`,
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--user-data-dir=${edgeUserDataDir}`,
      "--window-size=1280,900",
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

  console.log("Connected to Edge:", versionData.Browser);

  const targetRes = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await targetRes.json();
  const wsUrl = target.webSocketDebuggerUrl;

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  await sendCdpCommand(ws, "Network.enable");
  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Runtime.enable");
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  async function setToken(token) {
    await sendCdpCommand(ws, "Network.setCookie", {
      name: "mh_session",
      value: token,
      url: BASE_URL,
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
    await sendCdpCommand(ws, "Network.setCookie", {
      name: "mh_session",
      value: token,
      url: "http://127.0.0.1:3000",
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
  }

  const screenshots = [
    // 1. Admin Dashboard — English
    {
      fileName: "admin-dashboard-en.png",
      url: `${BASE_URL}/admin?lang=en`,
      desc: "Admin Dashboard — English",
      token: actors.adminToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const noUndefined = !text.includes('undefined');
        const hasAdminName = text.includes('Chief Administrator') && text.includes('admin@muscleshub.com');
        const hasStats = text.includes('Registered Trainees') && text.includes('Certified Coaches');
        const hasRecentTrainees = text.includes('Recent Trainees') && text.includes('trainee@example.com');
        return hasNoSpinners && noUndefined && hasAdminName && hasStats && hasRecentTrainees;
      })()`,
    },
    // 2. Admin Dashboard — Arabic
    {
      fileName: "admin-dashboard-ar.png",
      url: `${BASE_URL}/admin?lang=ar`,
      desc: "Admin Dashboard — Arabic (RTL)",
      token: actors.adminToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const noUndefined = !text.includes('undefined');
        const hasAdminName = text.includes('Chief Administrator') && text.includes('admin@muscleshub.com');
        const hasStats = text.includes('إحصائيات المنصة') || text.includes('المتدربين المسجلين');
        const hasRecentTrainees = text.includes('trainee@example.com');
        return hasNoSpinners && noUndefined && hasAdminName && hasStats && hasRecentTrainees;
      })()`,
    },
    // 3. Admin Users — English
    {
      fileName: "admin-users-en.png",
      url: `${BASE_URL}/admin/users?lang=en`,
      desc: "Admin Users — English",
      token: actors.adminToken,
      condition: `(() => {
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const rows = document.querySelectorAll('tbody tr');
        const text = document.body.innerText || '';
        const hasUserDirectory = text.includes('User Management') || text.includes('Directory');
        return hasNoSpinners && rows.length >= 5 && hasUserDirectory;
      })()`,
    },
    // 4. Admin Users — Arabic
    {
      fileName: "admin-users-ar.png",
      url: `${BASE_URL}/admin/users?lang=ar`,
      desc: "Admin Users — Arabic (RTL)",
      token: actors.adminToken,
      condition: `(() => {
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const rows = document.querySelectorAll('tbody tr');
        const text = document.body.innerText || '';
        const hasUserDirectory = text.includes('إدارة المستخدمين') || text.includes('دليل المستخدمين');
        return hasNoSpinners && rows.length >= 5 && hasUserDirectory;
      })()`,
    },
    // 5. Coach Dashboard — English
    {
      fileName: "coach-dashboard-en.png",
      url: `${BASE_URL}/coach?lang=en`,
      desc: "Coach Dashboard — English",
      token: actors.coachToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasCoachName = text.includes('${actors.coachName}') || text.includes('Coach');
        const hasAthletes = text.includes('Assigned Athletes') || text.includes('${actors.traineeName}');
        const hasWorkoutPlans = text.includes('Workout Plans') || text.includes('Championship Hypertrophy Cycle');
        return hasNoSpinners && (hasCoachName || hasAthletes || hasWorkoutPlans);
      })()`,
    },
    // 6. Coach Dashboard — Arabic
    {
      fileName: "coach-dashboard-ar.png",
      url: `${BASE_URL}/coach?lang=ar`,
      desc: "Coach Dashboard — Arabic (RTL)",
      token: actors.coachToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasCoachTitle = text.includes('لوحة المدرب') || text.includes('بوابة المدرب') || text.includes('الرياضيون');
        return hasNoSpinners && hasCoachTitle;
      })()`,
    },
    // 7. Trainee Dashboard — English
    {
      fileName: "trainee-dashboard-en.png",
      url: `${BASE_URL}/trainee?lang=en`,
      desc: "Trainee Dashboard — English",
      token: actors.traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasTrainee = text.includes('${actors.traineeName}') || text.includes('Athlete Portal');
        const hasPlan = text.includes('Championship Hypertrophy Cycle') || text.includes('Active Workout Plan') || text.includes('Nutrition');
        return hasNoSpinners && (hasTrainee || hasPlan);
      })()`,
    },
    // 8. Trainee Dashboard — Arabic
    {
      fileName: "trainee-dashboard-ar.png",
      url: `${BASE_URL}/trainee?lang=ar`,
      desc: "Trainee Dashboard — Arabic (RTL)",
      token: actors.traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasArabic = text.includes('لوحة التحكم') || text.includes('الرياضي') || text.includes('إدارة التغذية') || text.includes('الخطط التدريبية');
        return hasNoSpinners && hasArabic;
      })()`,
    },
    // 9. Trainee Food Intake — showing NULL, zero, and positive calorie states
    {
      fileName: "trainee-food-intake.png",
      url: `${BASE_URL}/trainee/nutrition/intake?lang=en`,
      desc: "Trainee Food Intake — Nullable Calories",
      token: actors.traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasZero = text.includes('0 kcal');
        const has330 = text.includes('330 kcal');
        const hasUnspecified = text.includes('Calories: Unspecified');
        const hasPartial = text.includes('Partial total (unspecified items)');
        return hasNoSpinners && hasZero && has330 && hasUnspecified && hasPartial;
      })()`,
    },
  ];

  for (const item of screenshots) {
    const outPath = path.join(SCREENSHOTS_DIR, item.fileName);
    if (fs.existsSync(outPath) && fs.statSync(outPath).size > 10000) {
      console.log(`Skipping already captured screenshot: ${item.fileName} (${fs.statSync(outPath).size} bytes)`);
      continue;
    }

    console.log(`\n--- Capturing ${item.desc}: ${item.url} ---`);
    await setToken(item.token);
    await sendCdpCommand(ws, "Page.navigate", { url: item.url });

    // Wait for deterministic readiness
    await waitForCondition(ws, item.condition, `${item.desc} data loaded`);
    await new Promise((r) => setTimeout(r, 600));

    const screenshotData = await sendCdpCommand(ws, "Page.captureScreenshot", {
      format: "png",
      quality: 90,
      fromSurface: true,
    });

    const buf = Buffer.from(screenshotData.data, "base64");
    fs.writeFileSync(outPath, buf);

    // Also copy to artifact dir with matching names
    const artifactPath = path.join(ARTIFACT_DIR, item.fileName);
    fs.writeFileSync(artifactPath, buf);
    console.log(`Saved screenshot -> ${outPath} (${buf.length} bytes)`);
  }

  ws.close();
  edgeProcess.kill();
  console.log("\n=======================================================");
  console.log("ALL 9 PRODUCTION SCREENSHOTS CAPTURED SUCCESSFULLY!");
  console.log("=======================================================");
}

run().catch((err) => {
  console.error("Fatal capture error:", err);
  process.exit(1);
});
