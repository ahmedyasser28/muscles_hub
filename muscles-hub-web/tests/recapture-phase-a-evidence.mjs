// Recapture Phase A Evidence Suite
// Generates genuine, distinct, authenticated screenshots across desktop, mobile, and delete flows

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const CDP_PORT = 9228;
const BACKEND_URL = "http://localhost:5137";
const FRONTEND_URL = "http://localhost:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const SCREENSHOTS_DIR = "D:\\TOT_INTERN\\Muscles_Hub\\screenshots\\phase-a-evidence";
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

const adminToken = createSignedJwt(3, "Admin", "admin@example.com", "System Administrator");
const coachToken = createSignedJwt(4, "Coach", "ahmedyasser@example.com", "Ahmed Yasser");
const traineeToken = createSignedJwt(5, "Trainee", "trainee@example.com", "Tariq Trainee");

async function waitForServer(url, timeoutMs = 45000, desc = "Server") {
  const start = Date.now();
  console.log(`Waiting for ${desc} at ${url}...`);
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok || res.status === 401 || res.status === 404 || res.status === 307) {
        console.log(`  -> ${desc} ready in ${Date.now() - start}ms (HTTP ${res.status})`);
        return true;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 600));
  }
  throw new Error(`Timeout waiting for ${desc} at ${url}`);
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
      } catch {}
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

function killProcessTree(pid) {
  if (!pid) return;
  try {
    execSync(`taskkill /pid ${pid} /T /F`, { stdio: "ignore" });
  } catch {}
}

async function main() {
  console.log("================================================================================");
  console.log("       RECAPTURING GENUINE AUTHENTICATED PHASE A EVIDENCE SCREENSHOTS          ");
  console.log("================================================================================");

  try {
    execSync('powershell -Command "Get-Process -Name dotnet -ErrorAction SilentlyContinue | Stop-Process -Force"', { stdio: "ignore" });
  } catch {}

  // 1. Start Backend API
  console.log("\n[1/5] Starting .NET 10 Web API Backend on port 5137...");
  const backendProc = spawn(
    "dotnet",
    ["run", "--project", "D:\\TOT_INTERN\\Muscles_Hub\\IMPLEMENTATION\\Muscles_Hub\\Muscles_Hub\\Muscles_Hub.csproj", "--launch-profile", "http"],
    { stdio: "inherit", detached: false }
  );

  await waitForServer(`${BACKEND_URL}/api/coaches`, 45000, ".NET 10 API");

  // 2. Start Next.js Web App
  console.log("\n[2/5] Starting Next.js Web App on port 3000...");
  const frontendProc = spawn(
    "npm.cmd",
    ["--prefix", "D:\\TOT_INTERN\\Muscles_Hub\\muscles-hub-web", "run", "start"],
    { stdio: "inherit", detached: false, shell: true }
  );

  await waitForServer(`${FRONTEND_URL}`, 45000, "Next.js Web App");

  // 3. Setup Test Meal and Food for Delete Flow
  const testFoodName = `Steel Cut Oats Cinnamon ${Date.now().toString().slice(-6)}`;
  console.log(`\n[3/5] Setting up test food item ("${testFoodName}") for deletion verification...`);
  const mealRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/5/intake-meals`, {
    method: "POST",
    headers: { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      mealNameSnapshot: "Energy Morning Fuel",
      consumedAtUtc: new Date().toISOString(),
    }),
  });
  const meal = await mealRes.json();
  const mealId = meal.id;

  const foodRes = await fetch(`${BACKEND_URL}/api/nutrition/intake-meals/${mealId}/foods`, {
    method: "POST",
    headers: { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      foodNameSnapshot: testFoodName,
      quantity: 120,
      unit: "grams",
      calories: 220,
      proteinGrams: 8,
      carbohydrateGrams: 40,
      fatGrams: 3.5,
    }),
  });
  const food = await foodRes.json();
  console.log(`  Created Meal #${mealId} and Food Item #${food.id} ("${testFoodName}")`);

  // 4. Launch Headless Edge via CDP
  console.log("\n[4/5] Launching Headless Edge CDP on port " + CDP_PORT + "...");
  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_phase_a_" + Date.now());

  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--user-data-dir=${edgeUserDataDir}`,
      "--window-size=1400,900",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  let versionData = null;
  for (let i = 0; i < 25; i++) {
    await new Promise((r) => setTimeout(r, 400));
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`);
      if (res.ok) {
        versionData = await res.json();
        break;
      }
    } catch {}
  }

  if (!versionData) {
    edgeProcess.kill();
    throw new Error("Could not connect to Edge DevTools port");
  }

  const targetRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await targetRes.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  await sendCdpCommand(ws, "Network.enable");
  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Runtime.enable");

  // Auto-accept window.confirm for food deletion
  ws.addEventListener("message", async (event) => {
    try {
      const msg = JSON.parse(event.data);
      if (msg.method === "Page.javascriptDialogOpening") {
        console.log(`    [CDP Dialog] Auto-accepting dialog: "${msg.params.message}"`);
        await sendCdpCommand(ws, "Page.handleJavaScriptDialog", { accept: true });
      }
    } catch {}
  });

  async function setSessionCookie(token) {
    await sendCdpCommand(ws, "Network.clearBrowserCookies");
    await sendCdpCommand(ws, "Network.setCookie", {
      name: "mh_session",
      value: token,
      url: FRONTEND_URL,
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
  }

  async function setViewport(width, height, isMobile = false) {
    await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: isMobile,
    });
  }

  async function capture(fileName) {
    const screenshotData = await sendCdpCommand(ws, "Page.captureScreenshot", {
      format: "png",
      quality: 90,
      fromSurface: true,
    });
    const buf = Buffer.from(screenshotData.data, "base64");
    const localPath = path.join(SCREENSHOTS_DIR, fileName);
    fs.writeFileSync(localPath, buf);

    const artPath = path.join(ARTIFACT_DIR, fileName);
    fs.writeFileSync(artPath, buf);

    console.log(`  [OK] Saved ${fileName} (${buf.length} bytes)`);
    return buf;
  }

  console.log("\n[5/5] Executing and Capturing Genuine Role-Specific Screenshots...");

  // 1. Admin Desktop Navigation
  console.log("\n--- [1/10] Admin Desktop Navigation (/admin/users?lang=en) ---");
  await setViewport(1400, 900, false);
  await setSessionCookie(adminToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/admin/users?lang=en` });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return !t.includes('Sign In') && t.includes('User Management') && t.includes('trainee@example.com');
    })()`,
    "Admin Users Management Page loaded"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("desktop-nav-admin-users-en.png");

  // 2. Coach Desktop Workouts (English)
  console.log("\n--- [2/10] Coach Desktop Workouts (/coach/workouts?lang=en) ---");
  await setViewport(1400, 900, false);
  await setSessionCookie(coachToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/workouts?lang=en` });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return !t.includes('Sign In') && t.includes('Workout Plans') && (t.includes('New Coaching Plan') || t.includes('Coaching Workout Programs') || t.includes('Ahmed Yasser'));
    })()`,
    "Coach Workouts English Page loaded"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("desktop-nav-coach-workouts-en.png");

  // 3. Coach Desktop Workouts (Arabic RTL)
  console.log("\n--- [3/10] Coach Desktop Workouts Arabic RTL (/coach/workouts?lang=ar) ---");
  await setViewport(1400, 900, false);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/workouts?lang=ar` });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return document.documentElement.dir === 'rtl' && !t.includes('تسجيل الدخول') && (t.includes('البرامج والخطط التدريبية') || t.includes('الخطط التدريبية') || t.includes('إدارة التدريب') || t.includes('خطة تدريبية'));
    })()`,
    "Coach Workouts Arabic RTL Page loaded"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("desktop-nav-coach-workouts-ar.png");

  // 4. Trainee Desktop Workouts (English)
  console.log("\n--- [4/10] Trainee Desktop Workouts (/trainee/workouts?lang=en) ---");
  await setViewport(1400, 900, false);
  await setSessionCookie(traineeToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee/workouts?lang=en` });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return !t.includes('Sign In') && (t.includes('Assigned Workout Plans') || t.includes('Workout Plans') || t.includes('resistance training programs') || t.includes('No Workout Plans Assigned Yet'));
    })()`,
    "Trainee Workouts Page loaded"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("desktop-nav-trainee-workouts-en.png");

  // 5. Admin Mobile Navigation Drawer
  console.log("\n--- [5/10] Admin Mobile Drawer (390x844) ---");
  await setViewport(390, 844, true);
  await setSessionCookie(adminToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/admin?lang=en` });
  await waitForCondition(
    ws,
    `Boolean(document.querySelector('button[aria-label="Toggle navigation menu"]'))`,
    "Admin Mobile View Ready"
  );
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `document.querySelector('button[aria-label="Toggle navigation menu"]').click()`,
  });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return (t.includes('System Administrator') || t.includes('Admin')) && t.includes('User Management');
    })()`,
    "Admin Mobile Drawer Opened"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("mobile-nav-admin-drawer.png");

  // 6. Coach Mobile Navigation Drawer
  console.log("\n--- [6/10] Coach Mobile Drawer (390x844) ---");
  await setViewport(390, 844, true);
  await setSessionCookie(coachToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach?lang=en` });
  await waitForCondition(
    ws,
    `Boolean(document.querySelector('button[aria-label="Toggle navigation menu"]'))`,
    "Coach Mobile View Ready"
  );
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `document.querySelector('button[aria-label="Toggle navigation menu"]').click()`,
  });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return (t.includes('Ahmed Yasser') || t.includes('Coach')) && (t.includes('Requests') || t.includes('Trainees') || t.includes('Workouts'));
    })()`,
    "Coach Mobile Drawer Opened"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("mobile-nav-coach-drawer.png");

  // 7. Trainee Arabic Mobile Navigation Drawer
  console.log("\n--- [7/10] Trainee Arabic Mobile Drawer (390x844 RTL) ---");
  await setViewport(390, 844, true);
  await setSessionCookie(traineeToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee?lang=ar` });
  await waitForCondition(
    ws,
    `Boolean(document.querySelector('button[aria-label="Toggle navigation menu"]'))`,
    "Trainee Arabic Mobile View Ready"
  );
  await new Promise((r) => setTimeout(r, 1200));
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const btn = document.querySelector('button[aria-label="Toggle navigation menu"]');
      if (btn) btn.click();
    })()`,
  });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return (t.includes('دليل المدربين') || t.includes('سجل الوجبات') || t.includes('التمارين') || t.includes('قائمة المتدرب')) && (t.includes('Tariq Trainee') || t.includes('Trainee') || t.includes('متدرب'));
    })()`,
    "Trainee Arabic Mobile Drawer Opened"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("mobile-nav-trainee-drawer-ar.png");

  // 8. Food Item Present Before Deletion
  console.log("\n--- [8/10] Food Item Present Before Deletion (/trainee/nutrition/intake) ---");
  await setViewport(1280, 800, false);
  await setSessionCookie(traineeToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee/nutrition/intake?lang=en` });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return t.includes('Daily Food Intake') && t.includes('${testFoodName}');
    })()`,
    "Food Item Present in DOM"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("e2e-delete-step1-food-present-before.png");

  // 9. Food Item Deleted Without Refresh
  console.log("\n--- [9/10] Executing Food Deletion in DOM (Item Removed Without Refresh) ---");
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const spans = Array.from(document.querySelectorAll('span'));
      const targetSpan = spans.find(s => s.innerText && s.innerText.includes('${testFoodName}'));
      if (targetSpan) {
        const row = targetSpan.closest('.flex.items-center.justify-between') || targetSpan.parentElement.parentElement;
        const delBtn = row.querySelector('button');
        if (delBtn) delBtn.click();
      }
    })()`,
  });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return !t.includes('${testFoodName}');
    })()`,
    "Food Item Successfully Removed from DOM"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("e2e-delete-step2-food-deleted-no-refresh.png");

  // 10. Protected User Deletion Failure with Genuine Error Notification
  console.log("\n--- [10/10] Protected Deletion Error Notification (/admin/users?lang=en) ---");
  await setViewport(1280, 800, false);
  await setSessionCookie(adminToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/admin/users?lang=en` });
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return t.includes('User Management') && t.includes('trainee@example.com');
    })()`,
    "Admin Users Page Ready for Protected Deletion Test"
  );

  // Click delete account button on User #5 row
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const rows = Array.from(document.querySelectorAll('tr'));
      const user5Row = rows.find(r => r.innerText.includes('trainee@example.com'));
      if (user5Row) {
        const btns = Array.from(user5Row.querySelectorAll('button'));
        const delBtn = btns.find(b => b.title === 'Delete Account' || b.querySelector('svg.lucide-trash-2'));
        if (delBtn) delBtn.click();
      }
    })()`,
  });

  // Modal opens -> click confirm Delete Account button
  await new Promise((r) => setTimeout(r, 800));
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const modal = Array.from(document.querySelectorAll('div.fixed')).find(el => el.innerText.includes('Delete User Account')) || document.body;
      const confirmBtn = Array.from(modal.querySelectorAll('button')).find(b => b.innerText.includes('Delete Account') && !b.innerText.includes('Cancel'));
      if (confirmBtn) confirmBtn.click();
    })()`,
  });

  // Wait for 409 Conflict error alert to appear
  await waitForCondition(
    ws,
    `(() => {
      const t = document.body.innerText || '';
      return t.includes('Account deletion failed') || t.includes('cannot be deleted directly') || t.includes('This account has plans');
    })()`,
    "Protected Deletion 409 Conflict Error Notification Displayed"
  );
  await new Promise((r) => setTimeout(r, 600));
  await capture("e2e-delete-step3-protected-error-notification.png");

  // Compute Hashes and Verify All Screenshots are Unique
  console.log("\n--- Verifying Unique File Hashes Across All 10 Screenshots ---");
  const files = [
    "desktop-nav-admin-users-en.png",
    "desktop-nav-coach-workouts-en.png",
    "desktop-nav-coach-workouts-ar.png",
    "desktop-nav-trainee-workouts-en.png",
    "mobile-nav-admin-drawer.png",
    "mobile-nav-coach-drawer.png",
    "mobile-nav-trainee-drawer-ar.png",
    "e2e-delete-step1-food-present-before.png",
    "e2e-delete-step2-food-deleted-no-refresh.png",
    "e2e-delete-step3-protected-error-notification.png",
  ];

  const hashes = new Map();
  for (const f of files) {
    const filePath = path.join(SCREENSHOTS_DIR, f);
    const buf = fs.readFileSync(filePath);
    const hash = crypto.createHash("sha256").update(buf).digest("hex");
    console.log(`  ${f}: ${hash.slice(0, 16)}... (${buf.length} bytes)`);
    if (hashes.has(hash)) {
      throw new Error(`DUPLICATE SCREENSHOT DETECTED! ${f} has identical hash with ${hashes.get(hash)}`);
    }
    hashes.set(hash, f);
  }
  console.log(`\n  [SUCCESS] All 10 screenshots have unique cryptographic SHA-256 hashes!`);

  // Compress into PHASE-A-EVIDENCE.zip
  console.log("\n--- Packaging PHASE-A-EVIDENCE.zip ---");
  const zipCmd = `powershell -Command "Compress-Archive -Path '${SCREENSHOTS_DIR}\\*.png' -DestinationPath '${ARTIFACT_DIR}\\PHASE-A-EVIDENCE.zip' -Force"`;
  execSync(zipCmd, { stdio: "inherit" });
  console.log(`  [OK] PHASE-A-EVIDENCE.zip successfully created in ${ARTIFACT_DIR}`);

  // Cleanup
  console.log("\nCleaning up processes...");
  try { ws.close(); } catch {}
  try { edgeProcess.kill(); } catch {}
  killProcessTree(frontendProc?.pid);
  killProcessTree(backendProc?.pid);

  console.log("\n================================================================================");
  console.log("       ALL PHASE A EVIDENCE SUCCESSFULLY RECAPTURED & PACKAGED!                 ");
  console.log("================================================================================");
}

main().catch((err) => {
  console.error("FATAL ERROR IN PHASE A RECAPTURE:", err);
  process.exit(1);
});
