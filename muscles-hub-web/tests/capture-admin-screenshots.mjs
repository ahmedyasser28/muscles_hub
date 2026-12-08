// Capture screenshots of Admin views and Trainee Food Intake (Nullable Calories)
// using Headless Edge via Chrome DevTools Protocol (CDP)
// Ensures full data readiness before capturing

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

const adminToken = createSignedJwt(999, "Admin", "admin@muscleshub.com", "Chief Administrator");

async function setupSeededTrainee() {
  const timestamp = Date.now();
  const email = `seed_trainee_${timestamp}@muscleshub.com`;
  const regRes = await fetch(`${BACKEND_URL}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "Password123!", fullName: "Tariq Al-Mansoor" }),
  });
  const regData = await regRes.json();
  const traineeId = regData.userId;
  const token = regData.token || createSignedJwt(traineeId, "Trainee", email, "Tariq Al-Mansoor");

  await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ dateOfBirth: "1997-04-12", heightCm: 182, sexCategory: "Male", timeZoneId: "UTC" }),
  });

  const mealRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeId}/intake-meals`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ mealNameSnapshot: "Precision Midday Nutrition", consumedAtUtc: new Date().toISOString() }),
  });
  const meal = await mealRes.json();

  // 1. Explicit zero calories
  await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      foodNameSnapshot: "Espresso with Filtered Water",
      quantity: 200,
      unit: "ml",
      calories: 0,
      proteinGrams: 0,
      carbohydrateGrams: 0,
      fatGrams: 0,
    }),
  });

  // 2. Omitted / Null calories (leave calories undefined)
  await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      foodNameSnapshot: "Traditional Roasted Vegetable Stew",
      quantity: 1,
      unit: "bowl",
      proteinGrams: 6,
      carbohydrateGrams: 22,
      fatGrams: 3,
    }),
  });

  // 3. Positive calories
  await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${meal.id}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      foodNameSnapshot: "Grilled Lemon Herb Chicken",
      quantity: 220,
      unit: "grams",
      calories: 330,
      proteinGrams: 58,
      carbohydrateGrams: 0,
      fatGrams: 6,
    }),
  });

  return token;
}

async function sendCdpCommand(ws, method, params = {}) {
  return new Promise((resolve) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener("message", handler);
          if (msg.error) {
            resolve(msg.error);
          } else {
            resolve(msg.result);
          }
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

async function capture() {
  console.log("Setting up seeded Trainee with explicit 0, null, and positive calories...");
  const traineeToken = await setupSeededTrainee();
  console.log("Seeded trainee created successfully.");

  console.log("Launching Edge in headless CDP mode on port " + PORT + "...");
  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_admin_cdp_" + Date.now());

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
    {
      artifactName: "screenshot-admin-dashboard-en.png",
      finalName: "admin-dashboard-en.png",
      url: `${BASE_URL}/admin?lang=en`,
      desc: "Admin Dashboard (English)",
      token: adminToken,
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
    {
      artifactName: "screenshot-admin-dashboard-ar.png",
      finalName: "admin-dashboard-ar.png",
      url: `${BASE_URL}/admin?lang=ar`,
      desc: "Admin Dashboard (Arabic RTL)",
      token: adminToken,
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
    {
      artifactName: "screenshot-admin-users-en.png",
      finalName: "admin-users-en.png",
      url: `${BASE_URL}/admin/users?lang=en`,
      desc: "User Management (English)",
      token: adminToken,
      condition: `(() => {
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const rows = document.querySelectorAll('tbody tr');
        const text = document.body.innerText || '';
        const hasUserDirectory = text.includes('User Management') || text.includes('Directory');
        const hasSampleUser = text.includes('trainee@example.com') || text.includes('trainer_1');
        return hasNoSpinners && rows.length >= 5 && hasUserDirectory && hasSampleUser;
      })()`,
    },
    {
      artifactName: "screenshot-admin-users-ar.png",
      finalName: "admin-users-ar.png",
      url: `${BASE_URL}/admin/users?lang=ar`,
      desc: "User Management (Arabic RTL)",
      token: adminToken,
      condition: `(() => {
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const rows = document.querySelectorAll('tbody tr');
        const text = document.body.innerText || '';
        const hasUserDirectory = text.includes('إدارة المستخدمين') || text.includes('دليل المستخدمين');
        const hasSampleUser = text.includes('trainee@example.com') || text.includes('trainer_1');
        return hasNoSpinners && rows.length >= 5 && hasUserDirectory && hasSampleUser;
      })()`,
    },
    {
      artifactName: "screenshot-trainee-intake-optional-cal-en.png",
      finalName: "trainee-intake-en.png",
      url: `${BASE_URL}/trainee/nutrition/intake?lang=en`,
      desc: "Trainee Food Intake with Nullable Calories (English)",
      token: traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasMeal = text.includes('Precision Midday Nutrition');
        const hasZero = text.includes('0 kcal');
        const has330 = text.includes('330 kcal');
        const hasUnspecified = text.includes('Calories: Unspecified');
        const hasPartial = text.includes('Partial total (unspecified items)');
        return hasNoSpinners && hasMeal && hasZero && has330 && hasUnspecified && hasPartial;
      })()`,
    },
    {
      artifactName: "screenshot-trainee-intake-optional-cal-ar.png",
      finalName: "trainee-intake-ar.png",
      url: `${BASE_URL}/trainee/nutrition/intake?lang=ar`,
      desc: "Trainee Food Intake with Nullable Calories (Arabic RTL)",
      token: traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const hasNoSpinners = document.querySelectorAll('.animate-spin').length === 0;
        const hasMeal = text.includes('Precision Midday Nutrition');
        const hasZero = text.includes('0 kcal');
        const has330 = text.includes('330 kcal');
        const hasUnspecified = text.includes('السعرات: غير محددة');
        const hasPartial = text.includes('مجموع جزئي (سعرات غير محددة)');
        return hasNoSpinners && hasMeal && hasZero && has330 && hasUnspecified && hasPartial;
      })()`,
    },
  ];

  for (const item of screenshots) {
    console.log(`\n--- Navigating to ${item.desc}: ${item.url} ---`);
    await setToken(item.token);
    await sendCdpCommand(ws, "Page.navigate", { url: item.url });

    // Deterministically wait for real content and no spinners
    await waitForCondition(ws, item.condition, `${item.desc} data loaded`);

    // Allow 600ms for smooth paint/transitions
    await new Promise((r) => setTimeout(r, 600));

    const screenshotData = await sendCdpCommand(ws, "Page.captureScreenshot", {
      format: "png",
      quality: 90,
      fromSurface: true,
    });

    const buf = Buffer.from(screenshotData.data, "base64");

    // Save to artifact directory
    const artifactPath = path.join(ARTIFACT_DIR, item.artifactName);
    fs.writeFileSync(artifactPath, buf);

    // Save to screenshots directory
    const screenshotPath = path.join(SCREENSHOTS_DIR, item.finalName);
    fs.writeFileSync(screenshotPath, buf);

    console.log(`Saved screenshot -> ${screenshotPath} (and ${artifactPath})`);
  }

  // Also capture the Food Intake Modal open state showing optional fields clearly
  console.log("\n--- Capturing Trainee Intake Add Food modal ---");
  await setToken(traineeToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/trainee/nutrition/intake?lang=en` });

  // First wait for food intake page to load
  await waitForCondition(
    ws,
    `(() => {
      const text = document.body.innerText || '';
      return text.includes('Precision Midday Nutrition') && document.querySelectorAll('.animate-spin').length === 0;
    })()`,
    "Intake page ready for modal opening"
  );

  // Click Add Food button
  console.log("Clicking 'Add Food' button to open modal...");
  const clickRes = await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const btn = buttons.find(b => b.textContent && b.textContent.includes('Add Food'));
      if (btn) {
        btn.click();
        return true;
      }
      return false;
    })()`,
    returnByValue: true,
  });

  if (!clickRes?.result?.value) {
    throw new Error("Failed to find or click 'Add Food' button");
  }

  // Wait for modal to be open and visible
  await waitForCondition(
    ws,
    `(() => {
      const modal = document.querySelector('[role="dialog"]');
      if (!modal) return false;
      const text = (modal.innerText || '').toLowerCase();
      const hasModalTitle = text.includes('add food item');
      const hasOptionalCal = text.includes('calories') && text.includes('optional');
      const hasInputs = modal.querySelectorAll('input').length >= 4;
      return hasModalTitle && hasOptionalCal && hasInputs;
    })()`,
    "Add Food modal visible with optional calorie input"
  );

  await new Promise((r) => setTimeout(r, 600));

  const modalScreenshotData = await sendCdpCommand(ws, "Page.captureScreenshot", {
    format: "png",
    quality: 90,
    fromSurface: true,
  });

  const modalBuf = Buffer.from(modalScreenshotData.data, "base64");
  const modalArtifactPath = path.join(ARTIFACT_DIR, "screenshot-trainee-food-modal-optional-cal.png");
  const modalScreenshotPath = path.join(SCREENSHOTS_DIR, "trainee-intake-modal.png");
  fs.writeFileSync(modalArtifactPath, modalBuf);
  fs.writeFileSync(modalScreenshotPath, modalBuf);
  console.log(`Saved screenshot -> ${modalScreenshotPath} (and ${modalArtifactPath})`);

  ws.close();
  edgeProcess.kill();
  console.log("\nAll 7 screenshots captured successfully with full data readiness!");
}

capture().catch((err) => {
  console.error("Fatal capture error:", err);
  process.exit(1);
});
