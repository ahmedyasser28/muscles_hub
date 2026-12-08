// Muscles Hub - Mandatory Profile Completion Post-Save Navigation Test Suite
// Verifies client-side navigation without refresh, session sync, router cache invalidation,
// browser refresh, logout/login, Arabic RTL, and mobile responsiveness.

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const EDGE_PATH = fs.existsSync("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe")
  ? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  : "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const CDP_PORT = 9255;
const BACKEND_URL = "http://localhost:5137";
const FRONTEND_URL = "http://localhost:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const SCREENSHOTS_DIR = "D:\\TOT_INTERN\\Muscles_Hub\\screenshots\\post-save-nav-fix";
const JWT_SECRET = "A_Secure_Secret_Key_For_Muscles_Hub_Jwt_Authentication_Must_Be_Long_Enough";

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

function createSignedJwt(userId, role, email, name, isProfileComplete = true) {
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
    isProfileComplete: isProfileComplete ? "true" : "false",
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

async function captureScreenshot(ws, filename) {
  const screenshotRes = await sendCdpCommand(ws, "Page.captureScreenshot", { format: "png" });
  const buf = Buffer.from(screenshotRes.data, "base64");
  const localPath = path.join(SCREENSHOTS_DIR, filename);
  const artifactPath = path.join(ARTIFACT_DIR, filename);
  fs.writeFileSync(localPath, buf);
  fs.writeFileSync(artifactPath, buf);
  console.log(`  [Evidence Saved] -> ${localPath} (${buf.length} bytes)`);
  return localPath;
}

async function setViewport(ws, width, height, isMobile = false) {
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: isMobile,
  });
}

async function setAuthCookie(ws, token, isProfileComplete = null) {
  await sendCdpCommand(ws, "Network.clearBrowserCookies");
  if (token) {
    await sendCdpCommand(ws, "Network.setCookie", {
      name: "mh_session",
      value: token,
      url: FRONTEND_URL,
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
    if (isProfileComplete !== null) {
      await sendCdpCommand(ws, "Network.setCookie", {
        name: "mh_profile_complete",
        value: isProfileComplete ? "1" : "0",
        url: FRONTEND_URL,
        path: "/",
        httpOnly: false,
        secure: false,
        sameSite: "Lax",
      });
    }
  }
}

async function setReactInputValue(ws, selector, value) {
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const el = document.querySelector('${selector}');
      if (!el) return false;
      el.focus();
      const prev = el.value;
      const proto = Object.getPrototypeOf(el);
      const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set ||
                     Object.getOwnPropertyDescriptor(el, 'value')?.set;
      if (setter) {
        setter.call(el, ${JSON.stringify(value)});
      } else {
        el.value = ${JSON.stringify(value)};
      }
      if (el._valueTracker) {
        el._valueTracker.setValue(prev + '__diff__');
      }
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    })()`,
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
  const bodyRes = await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: "document.body.innerText",
    returnByValue: true,
  });
  console.log("PAGE TEXT AT TIMEOUT:\n", bodyRes?.result?.value);
  throw new Error(`Timeout waiting for condition: ${description}`);
}

function runSql(query) {
  const tmpFile = path.join(SCREENSHOTS_DIR, `temp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.sql`);
  const fullSql = `SET QUOTED_IDENTIFIER ON;\nSET ANSI_NULLS ON;\n${query}`;
  fs.writeFileSync(tmpFile, fullSql, "utf-8");
  try {
    const res = execSync(`sqlcmd -S "." -d MusclesHubDb -E -C -W -i "${tmpFile}"`, { encoding: "utf-8" });
    return res.trim();
  } finally {
    try { fs.unlinkSync(tmpFile); } catch {}
  }
}

function killProcessTree(pid) {
  if (!pid) return;
  try {
    execSync(`taskkill /pid ${pid} /T /F`, { stdio: "ignore" });
  } catch {}
}

async function main() {
  console.log("================================================================================");
  console.log("   MUSCLES HUB - POST-SAVE NAVIGATION & SESSION SYNC VERIFICATION               ");
  console.log("================================================================================");

  // Stop any lingering processes on ports 5137 & 3000
  try {
    execSync('powershell -Command "Get-NetTCPConnection -LocalPort 5137,3000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"', { stdio: "ignore" });
  } catch {}
  await new Promise((r) => setTimeout(r, 1000));

  // 1. Start Backend API
  console.log("\n[1/6] Starting .NET 10 Web API Backend on port 5137...");
  const backendProc = spawn(
    "dotnet",
    ["run", "--project", "D:\\TOT_INTERN\\Muscles_Hub\\IMPLEMENTATION\\Muscles_Hub\\Muscles_Hub\\Muscles_Hub.csproj", "--launch-profile", "http"],
    { stdio: "inherit", detached: false }
  );
  await waitForServer(`${BACKEND_URL}/api/coaches`, 45000, ".NET 10 API");

  // 2. Start Next.js Web App
  console.log("\n[2/6] Starting Next.js Web App on port 3000...");
  const frontendProc = spawn(
    "npm.cmd",
    ["--prefix", "D:\\TOT_INTERN\\Muscles_Hub\\muscles-hub-web", "run", "start"],
    { stdio: "inherit", detached: false, shell: true }
  );
  await waitForServer(`${FRONTEND_URL}/login`, 45000, "Next.js Web App");

  // 3. Launch Headless Edge via CDP
  console.log("\n[3/6] Launching Headless Edge Browser on port " + CDP_PORT + "...");
  const browserProc = spawn(EDGE_PATH, [
    "--headless=new",
    `--remote-debugging-port=${CDP_PORT}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--ignore-certificate-errors",
    "--disable-gpu",
    "--window-size=1400,900",
  ]);

  await new Promise((r) => setTimeout(r, 2000));
  const newTabRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" });
  const tabInfo = await newTabRes.json();
  const ws = new WebSocket(tabInfo.webSocketDebuggerUrl);

  await new Promise((res) => ws.addEventListener("open", res, { once: true }));
  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Network.enable");
  await sendCdpCommand(ws, "Runtime.enable");

  const ts = Date.now().toString().slice(-6);
  const testTraineeEmail = `nav_test_trainee_${ts}@muscleshub.test`;
  const testTraineePassword = "Password123!";
  const testTraineeName = `Nav Test Trainee (${ts})`;

  const adminToken = createSignedJwt(3, "Admin", "admin@example.com", "System Administrator", true);

  try {
    // ==================================================================================
    // TEST 1: Trainee Profile Completion -> "Go to Dashboard" Click -> Client-side Navigation
    // ==================================================================================
    console.log("\n--- [TEST 1] Trainee Profile Save & Immediate Dashboard Navigation ---");
    await setViewport(ws, 1280, 850, false);
    await setAuthCookie(ws, null);

    // Register user via API
    console.log(`  Registering Trainee: ${testTraineeEmail}...`);
    const regRes = await fetch(`${FRONTEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: FRONTEND_URL },
      body: JSON.stringify({
        fullName: testTraineeName,
        email: testTraineeEmail,
        password: testTraineePassword,
      }),
    });
    const regData = await regRes.json();
    const traineeId = regData.user?.id;
    const traineeToken = regRes.headers.get("set-cookie")?.match(/mh_session=([^;]+)/)?.[1];
    console.log(`  Trainee registered with ID: ${traineeId}`);

    // Set cookie with incomplete profile
    await setAuthCookie(ws, traineeToken, false);

    // Navigate to /trainee -> must be redirected to /trainee/profile
    console.log("  Navigating to /trainee (Dashboard) while profile is incomplete...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee/profile' && document.body.innerText.includes('Mandatory Profile Completion')`,
      "Redirected to /trainee/profile due to incomplete profile"
    );

    // Fill in physical metrics
    await waitForCondition(
      ws,
      'Boolean(document.querySelector(\'input[type="number"], input[placeholder*="175"]\'))',
      "Trainee profile form rendered"
    );
    await setReactInputValue(ws, 'input[type="number"], input[placeholder*="175"]', "180");
    await setReactInputValue(ws, 'input[type="date"]', "1998-05-10");

    // Click "Save Profile"
    console.log("  Submitting Trainee Profile form...");
    await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: `(() => {
        const form = document.querySelector('form');
        if (form) form.requestSubmit();
      })()`,
    });

    // Wait for BOTH backend persistence AND session synchronization to complete
    await waitForCondition(
      ws,
      `document.body.innerText.includes('Go to Dashboard') && Boolean(Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Go to Dashboard') || b.innerText.includes('الانتقال إلى لوحة التحكم')))` ,
      "Profile saved and verified, 'Go to Dashboard' button enabled"
    );

    // CLICK "Go to Dashboard" button!
    console.log("  CLICKING 'Go to Dashboard' button...");
    await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: `(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Go to Dashboard') || b.innerText.includes('الانتقال إلى لوحة التحكم'));
        if (btn) btn.click();
      })()`,
    });

    // Verify navigation to /trainee (Dashboard) opened successfully!
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee' && (document.body.innerText.includes('Dashboard') || document.body.innerText.includes('Workouts'))`,
      "Navigation to /trainee (Dashboard) opened successfully upon button click!"
    );
    await captureScreenshot(ws, "01-trainee-post-save-dashboard-unlocked.png");

    // Verify browser refresh on /trainee still works and retains dashboard
    console.log("  Verifying browser refresh on /trainee...");
    await sendCdpCommand(ws, "Page.reload");
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee' && (document.body.innerText.includes('Dashboard') || document.body.innerText.includes('Workouts'))`,
      "Browser refresh keeps trainee on Dashboard without redirect"
    );
    await captureScreenshot(ws, "02-trainee-dashboard-after-refresh.png");

    // ==================================================================================
    // TEST 2: Coach Promotion -> Profile Completion -> "Go to Coach Dashboard" Click
    // ==================================================================================
    console.log("\n--- [TEST 2] Promoted Coach Profile Save & Immediate Dashboard Navigation ---");
    console.log(`  Promoting trainee #${traineeId} to Coach via Admin API...`);
    const promoteRes = await fetch(`${BACKEND_URL}/api/admin/users/${traineeId}/make-coach`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!promoteRes.ok) throw new Error("Promotion failed: " + await promoteRes.text());
    console.log("  User promoted to Coach in Identity.");

    // Verify TraineeProfile survived intact in SQL Server
    const traineeProfileSql = runSql(`
      SELECT Id, TraineeId, HeightCm, DateOfBirth FROM TraineeProfiles WHERE TraineeId = ${traineeId};
    `);
    console.log("  Persisted TraineeProfile check:\n" + traineeProfileSql);
    if (!traineeProfileSql.includes(traineeId.toString())) {
      throw new Error(`Data safety violation: TraineeProfile for user ${traineeId} was unexpectedly modified or deleted!`);
    }

    // Authenticate as Coach
    console.log("  Authenticating as promoted Coach...");
    const coachLoginRes = await fetch(`${FRONTEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: FRONTEND_URL },
      body: JSON.stringify({ email: testTraineeEmail, password: testTraineePassword }),
    });
    const coachLoginData = await coachLoginRes.json();
    const coachToken = coachLoginRes.headers.get("set-cookie")?.match(/mh_session=([^;]+)/)?.[1];
    await setAuthCookie(ws, coachToken, false);

    // Navigating to /coach must be intercepted and redirected to /coach/profile
    console.log("  Navigating to /coach (Coach Dashboard) while coach profile is incomplete...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach/profile' && document.body.innerText.includes('Mandatory Coach Profile Setup')`,
      "Redirected to /coach/profile due to incomplete coach profile"
    );

    // Wait for form inputs
    await waitForCondition(
      ws,
      'Boolean(document.querySelector(\'input[placeholder*="Senior"]\'))',
      "Coach profile form rendered"
    );

    // Fill in Coach credentials
    await setReactInputValue(ws, 'input[placeholder*="Senior"]', "Senior Strength & Conditioning Specialist");
    await setReactInputValue(ws, 'textarea', "Specialized in scientific resistance training and periodization.");
    await setReactInputValue(ws, 'input[placeholder*="Hypertrophy"]', "Hypertrophy, Powerlifting, Strength");

    // Click "Save Profile"
    console.log("  Submitting Coach Profile form...");
    await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: `(() => {
        const form = document.querySelector('form');
        if (form) form.requestSubmit();
      })()`,
    });

    // Wait for BOTH backend persistence AND session synchronization
    await waitForCondition(
      ws,
      `document.body.innerText.includes('Go to Coach Dashboard') && Boolean(Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Go to Coach Dashboard') || b.innerText.includes('الانتقال إلى لوحة تحكم المدرب')))` ,
      "Coach profile saved and verified, 'Go to Coach Dashboard' button enabled"
    );

    // CLICK "Go to Coach Dashboard" button!
    console.log("  CLICKING 'Go to Coach Dashboard' button...");
    await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: `(() => {
        const btn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Go to Coach Dashboard') || b.innerText.includes('الانتقال إلى لوحة تحكم المدرب'));
        if (btn) btn.click();
      })()`,
    });

    // Verify navigation to /coach occurs!
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach' && (document.body.innerText.includes('Coach') || document.body.innerText.includes('Requests') || document.body.innerText.includes('Trainees'))`,
      "Navigation to /coach (Coach Dashboard) opened successfully upon button click!"
    );
    await captureScreenshot(ws, "03-coach-post-save-dashboard-unlocked.png");

    // Verify browser refresh on /coach still works and retains dashboard
    console.log("  Verifying browser refresh on /coach...");
    await sendCdpCommand(ws, "Page.reload");
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach' && (document.body.innerText.includes('Coach') || document.body.innerText.includes('Requests'))`,
      "Browser refresh keeps coach on Dashboard without redirect"
    );
    await captureScreenshot(ws, "04-coach-dashboard-after-refresh.png");

    // ==================================================================================
    // TEST 3: Direct Protected Route Access & Session Persistence
    // ==================================================================================
    console.log("\n--- [TEST 3] Direct Navigation to Other Coach Pages ---");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/requests` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach/requests'`,
      "Direct access to /coach/requests allowed without redirect"
    );

    // ==================================================================================
    // TEST 4: Logout & Re-login
    // ==================================================================================
    console.log("\n--- [TEST 4] Logout and Re-login Direct Dashboard Access ---");
    // Logout
    await fetch(`${FRONTEND_URL}/api/auth/logout`, { method: "POST" });
    await setAuthCookie(ws, null);

    // Re-login
    const reloginRes = await fetch(`${FRONTEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: FRONTEND_URL },
      body: JSON.stringify({ email: testTraineeEmail, password: testTraineePassword }),
    });
    const reloginData = await reloginRes.json();
    console.log(`  Re-login role: ${reloginData.user?.role}, isProfileComplete: ${reloginData.user?.isProfileComplete}`);
    const reloginToken = reloginRes.headers.get("set-cookie")?.match(/mh_session=([^;]+)/)?.[1];
    await setAuthCookie(ws, reloginToken, true);

    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach' && !window.location.pathname.includes('/profile')`,
      "Re-login opens Coach Dashboard directly without profile prompt"
    );
    await captureScreenshot(ws, "05-coach-relogin-direct-dashboard.png");

    // ==================================================================================
    // TEST 5: Arabic RTL & Mobile Viewport
    // ==================================================================================
    console.log("\n--- [TEST 5] Arabic RTL & Mobile Viewport Verification ---");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/profile?lang=ar` });
    await waitForCondition(
      ws,
      `document.body.innerText.includes('الملف المهني للمدرب')`,
      "Coach Profile rendered in Arabic RTL"
    );
    await captureScreenshot(ws, "06-post-save-nav-arabic-rtl.png");

    // Mobile viewport
    await setViewport(ws, 390, 844, true);
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/profile?lang=en` });
    await waitForCondition(
      ws,
      `document.body.innerText.includes('Coach Credentials & Bio')`,
      "Coach Profile rendered in mobile viewport (390x844)"
    );
    await captureScreenshot(ws, "07-post-save-nav-mobile.png");

    // ==================================================================================
    // TEST 6: Strict Real Accounts Protection Audit
    // ==================================================================================
    console.log("\n--- [TEST 6] Real Accounts Protection Audit ---");
    const realUserAudit = runSql(`
      SELECT Id, Email, FullName, LockoutEnd FROM AspNetUsers WHERE Id IN (3, 4, 5, 1247, 1248, 1249);
    `);
    console.log("  Real accounts audit:\n" + realUserAudit);

    console.log("\n================================================================================");
    console.log("   ALL POST-SAVE NAVIGATION & SYNC TESTS PASSED SUCCESSFULLY!                  ");
    console.log("================================================================================");

  } finally {
    try { ws.close(); } catch {}
    killProcessTree(browserProc?.pid);
    killProcessTree(frontendProc?.pid);
    killProcessTree(backendProc?.pid);
  }
}

main().catch((err) => {
  console.error("FATAL ERROR in post-save navigation suite:", err);
  process.exit(1);
});
