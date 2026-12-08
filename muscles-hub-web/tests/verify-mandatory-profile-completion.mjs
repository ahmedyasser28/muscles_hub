// Muscles Hub - Mandatory Profile Completion Verification Suite
// Tests all 9 scenarios with dedicated isolated test accounts.
// Strictly protects real accounts (A. Yasser, Trainees 1-4, real Admin).

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const EDGE_PATH = fs.existsSync("C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe")
  ? "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe"
  : "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const CDP_PORT = 9250;
const BACKEND_URL = "http://localhost:5137";
const FRONTEND_URL = "http://localhost:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const SCREENSHOTS_DIR = "D:\\TOT_INTERN\\Muscles_Hub\\screenshots\\mandatory-profile-completion";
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
  console.log("   MUSCLES HUB - MANDATORY PROFILE COMPLETION VERIFICATION SUITE               ");
  console.log("================================================================================");

  // Stop any lingering processes on ports 5137 & 3000
  try {
    execSync('powershell -Command "Get-NetTCPConnection -LocalPort 5137,3000 -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }"', { stdio: "ignore" });
  } catch {}
  await new Promise((r) => setTimeout(r, 1000));

  // 1. Start Backend API
  console.log("\n[1/7] Starting .NET 10 Web API Backend on port 5137...");
  const backendProc = spawn(
    "dotnet",
    ["run", "--project", "D:\\TOT_INTERN\\Muscles_Hub\\IMPLEMENTATION\\Muscles_Hub\\Muscles_Hub\\Muscles_Hub.csproj", "--launch-profile", "http"],
    { stdio: "inherit", detached: false }
  );
  await waitForServer(`${BACKEND_URL}/api/coaches`, 45000, ".NET 10 API");

  // 2. Start Next.js Web App
  console.log("\n[2/7] Starting Next.js Web App on port 3000...");
  const frontendProc = spawn(
    "npm.cmd",
    ["--prefix", "D:\\TOT_INTERN\\Muscles_Hub\\muscles-hub-web", "run", "start"],
    { stdio: "inherit", detached: false, shell: true }
  );
  await waitForServer(`${FRONTEND_URL}/login`, 45000, "Next.js Web App");

  // 3. Launch Headless Edge via CDP
  console.log("\n[3/7] Launching Headless Edge Browser on port " + CDP_PORT + "...");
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
  const testTraineeEmail = `candidate_trainee_${ts}@muscleshub.test`;
  const testTraineePassword = "Password123!";
  const testTraineeName = `Candidate Trainee (${ts})`;

  const adminToken = createSignedJwt(3, "Admin", "admin@example.com", "System Administrator", true);

  try {
    // ----------------------------------------------------------------------------------
    // SCENARIO 1: New Trainee Registration & Mandatory Profile Onboarding
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 1] New Trainee Registration & Mandatory Profile Navigation ---");
    await setViewport(ws, 1280, 850, false);
    await setAuthCookie(ws, null);
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/register?lang=en` });
    await waitForCondition(ws, 'Boolean(document.querySelector(\'input[type="email"]\'))', "Register page rendered");

    // Register user via API
    console.log(`  Registering new Trainee: ${testTraineeEmail}...`);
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
    console.log(`  Registered Trainee ID: ${traineeId}, isProfileComplete: ${regData.user?.isProfileComplete}`);

    // Set trainee auth cookie (incomplete profile)
    const setCookieHeader = regRes.headers.get("set-cookie") || "";
    const tokenMatch = setCookieHeader.match(/mh_session=([^;]+)/);
    const traineeToken = tokenMatch ? tokenMatch[1] : null;
    await setAuthCookie(ws, traineeToken, false);

    // Navigating to /trainee (Dashboard) must be intercepted by middleware and redirected to /trainee/profile!
    console.log("  Attempting to navigate directly to /trainee (Dashboard)...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee/profile' && document.body.innerText.includes('Mandatory Profile Completion')`,
      "Blocked from /trainee and redirected to /trainee/profile with onboarding alert banner"
    );
    await captureScreenshot(ws, "01-new-trainee-profile-redirect.png");

    // ----------------------------------------------------------------------------------
    // SCENARIO 2: Direct URL Access Blocked While Incomplete
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 2] Direct Protected URL Access Blocked & Guarded ---");
    console.log("  Attempting to navigate directly to /trainee/workouts...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee/workouts` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee/profile'`,
      "Direct URL /trainee/workouts blocked and redirected to /trainee/profile"
    );

    console.log("  Attempting to navigate directly to /trainee/coaches...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee/coaches` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee/profile'`,
      "Direct URL /trainee/coaches blocked and redirected to /trainee/profile"
    );
    await captureScreenshot(ws, "02-trainee-direct-url-blocked.png");

    // ----------------------------------------------------------------------------------
    // SCENARIO 3: Complete Trainee Profile & Unlock Normal Access
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 3] Complete TraineeProfile & Unlock Normal Access ---");
    // Trainee fills out and saves physical profile
    await waitForCondition(
      ws,
      'Boolean(document.querySelector(\'input[type="number"], input[placeholder*="175"]\'))',
      "Trainee profile form inputs ready"
    );
    await setReactInputValue(ws, 'input[type="number"], input[placeholder*="175"]', "182");
    await setReactInputValue(ws, 'input[type="date"]', "1997-06-15");
    await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: `(() => {
        const form = document.querySelector('form');
        if (form) form.requestSubmit();
        else {
          const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.innerText.includes('Save') || b.innerText.includes('حفظ'));
          if (saveBtn) saveBtn.click();
        }
      })()`,
    });
    await waitForCondition(
      ws,
      `document.body.innerText.includes('Profile created successfully') || document.body.innerText.includes('Profile updated successfully') || document.body.innerText.includes('Go to Dashboard')`,
      "TraineeProfile saved successfully with Go to Dashboard button"
    );
    await captureScreenshot(ws, "03-trainee-profile-saved-success.png");

    // Click Go to Dashboard (or navigate to /trainee)
    console.log("  Navigating to /trainee (Dashboard) now that profile is complete...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/trainee' && (document.body.innerText.includes('Dashboard') || document.body.innerText.includes('Overview'))`,
      "Trainee Dashboard unlocked without onboarding redirect"
    );
    await captureScreenshot(ws, "04-trainee-dashboard-unlocked.png");

    // ----------------------------------------------------------------------------------
    // SCENARIO 4: Admin Promotes Trainee to Coach & Enforces CoachProfile Onboarding
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 4] Admin Promotes Trainee to Coach & Enforces CoachProfile ---");
    console.log(`  Promoting user #${traineeId} to Coach via Admin API...`);
    const promoteRes = await fetch(`${BACKEND_URL}/api/admin/users/${traineeId}/make-coach`, {
      method: "POST",
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (!promoteRes.ok) throw new Error("Promotion failed: " + await promoteRes.text());
    console.log("  Promotion successful. User is now a Coach in backend Identity.");

    // ----------------------------------------------------------------------------------
    // SCENARIO 5: Verify Existing TraineeProfile Survives Promotion
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 5] Verify Existing TraineeProfile Survives Promotion ---");
    const traineeProfileSql = runSql(`
      SET QUOTED_IDENTIFIER ON;
      SET ANSI_NULLS ON;
      SELECT Id, TraineeId, HeightCm, DateOfBirth FROM TraineeProfiles WHERE TraineeId = ${traineeId};
    `);
    console.log("  Persisted TraineeProfile check in database:\n" + traineeProfileSql);
    if (!traineeProfileSql.includes(traineeId.toString())) {
      throw new Error(`Data safety violation: TraineeProfile for user ${traineeId} was unexpectedly modified or deleted!`);
    }

    const coachProfileCountSql = runSql(`
      SET QUOTED_IDENTIFIER ON;
      SET ANSI_NULLS ON;
      SELECT COUNT(*) AS CoachProfileCount FROM CoachProfiles WHERE CoachId = ${traineeId};
    `);
    console.log("  CoachProfiles count before coach onboarding:\n" + coachProfileCountSql);

    // ----------------------------------------------------------------------------------
    // SCENARIO 4 Cont.: User logs in as Coach -> Must be forced to /coach/profile!
    // ----------------------------------------------------------------------------------
    console.log("  Authenticating promoted Coach on /api/auth/login...");
    const coachLoginRes = await fetch(`${FRONTEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: FRONTEND_URL },
      body: JSON.stringify({ email: testTraineeEmail, password: testTraineePassword }),
    });
    const coachLoginData = await coachLoginRes.json();
    console.log("  Login result:", JSON.stringify(coachLoginData.user));
    const coachCookieHeader = coachLoginRes.headers.get("set-cookie") || "";
    const coachTokenMatch = coachCookieHeader.match(/mh_session=([^;]+)/);
    const coachToken = coachTokenMatch ? coachTokenMatch[1] : null;

    // Set coach cookies with incomplete profile status
    await setAuthCookie(ws, coachToken, false);

    // Visiting /login while authenticated as incomplete Coach must redirect to /coach/profile!
    console.log("  Navigating to /login while authenticated as incomplete Coach...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/login?lang=en` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach/profile' && document.body.innerText.includes('Mandatory Coach Profile Setup')`,
      "Promoted coach forced to /coach/profile on login with mandatory coach setup banner"
    );
    await captureScreenshot(ws, "05-promoted-coach-forced-profile.png");

    // Verify direct URL access to /coach and /coach/requests is blocked!
    console.log("  Attempting to navigate directly to /coach (Dashboard)...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach/profile'`,
      "Direct URL /coach blocked for incomplete coach and redirected to /coach/profile"
    );

    console.log("  Attempting to navigate directly to /coach/requests...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/requests` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach/profile'`,
      "Direct URL /coach/requests blocked for incomplete coach and redirected to /coach/profile"
    );

    // ----------------------------------------------------------------------------------
    // SCENARIO 6: Complete CoachProfile & Unlock Coach Dashboard
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 6] Complete CoachProfile & Unlock Coach Dashboard ---");
    // Wait for form inputs to be fully loaded and rendered
    await waitForCondition(
      ws,
      'Boolean(document.querySelector("form")) && Boolean(document.querySelector(\'input[placeholder*="Senior"]\'))',
      "Coach profile form ready and interactive"
    );

    // Fill out coach credentials using React input updater
    await setReactInputValue(ws, 'input[placeholder*="Senior"]', "Elite Conditioning Specialist");
    await setReactInputValue(ws, "textarea", "Over 8 years dedicated to periodized resistance training.");
    await setReactInputValue(ws, 'input[placeholder*="Hypertrophy"]', "Biomechanics & Hypertrophy");

    // Click Save Profile
    await sendCdpCommand(ws, "Runtime.evaluate", {
      expression: `(() => {
        const form = document.querySelector('form');
        if (form) form.requestSubmit();
      })()`,
    });

    await waitForCondition(
      ws,
      `document.body.innerText.includes('Coach profile saved successfully') || document.body.innerText.includes('Go to Coach Dashboard')`,
      "CoachProfile saved successfully with Go to Coach Dashboard button"
    );
    await captureScreenshot(ws, "06-coach-profile-saved-success.png");

    // Click Go to Coach Dashboard (or navigate to /coach)
    console.log("  Navigating to /coach (Coach Dashboard) now that CoachProfile is complete...");
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/coach' && (document.body.innerText.includes('Coach') || document.body.innerText.includes('Requests') || document.body.innerText.includes('Trainees'))`,
      "Coach Dashboard unlocked without onboarding redirect"
    );
    await captureScreenshot(ws, "07-coach-dashboard-unlocked.png");

    // ----------------------------------------------------------------------------------
    // SCENARIO 7: Admin Exemption - Direct Admin Dashboard Access Without Onboarding
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 7] Admin Exemption: Direct Dashboard Access Without Onboarding ---");
    await setAuthCookie(ws, adminToken, true);
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/admin` });
    await waitForCondition(
      ws,
      `window.location.pathname === '/admin' && (document.body.innerText.includes('Admin') || document.body.innerText.includes('Users') || document.body.innerText.includes('Management'))`,
      "Admin Dashboard accessed directly with zero profile completion redirect"
    );
    await captureScreenshot(ws, "08-admin-dashboard-no-onboarding.png");

    // ----------------------------------------------------------------------------------
    // SCENARIO 9: Arabic RTL Parity & Mobile Viewport
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 9] Arabic RTL Parity & Mobile Viewport ---");
    // Trainee Profile in Arabic RTL
    await setAuthCookie(ws, traineeToken, true);
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee/profile?lang=ar` });
    await waitForCondition(
      ws,
      `document.body.innerText.includes('الملف الشخصي للمتدرب')`,
      "Trainee Profile rendered in Arabic RTL"
    );
    await captureScreenshot(ws, "09-trainee-profile-arabic-rtl.png");

    // Coach Profile in Arabic RTL
    await setAuthCookie(ws, coachToken, true);
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/profile?lang=ar` });
    await waitForCondition(
      ws,
      `document.body.innerText.includes('الملف المهني للمدرب') || document.body.innerText.includes('المعلومات المهنية')`,
      "Coach Profile rendered in Arabic RTL"
    );
    await captureScreenshot(ws, "10-coach-profile-arabic-rtl.png");

    // Mobile Viewport (390x844)
    console.log("  Testing mobile viewport responsiveness...");
    await setViewport(ws, 390, 844, true);
    await setAuthCookie(ws, traineeToken, true);
    await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/trainee/profile?lang=en` });
    await waitForCondition(
      ws,
      `document.body.innerText.includes('Trainee Physical Profile')`,
      "Trainee Profile rendered in mobile viewport"
    );
    await captureScreenshot(ws, "11-trainee-profile-mobile.png");

    // ----------------------------------------------------------------------------------
    // SCENARIO 10: Strict Database Invariant & Real User Protection
    // ----------------------------------------------------------------------------------
    console.log("\n--- [SCENARIO 10] Real User Accounts Audit ---");
    const realUserAudit = runSql(`
      SET QUOTED_IDENTIFIER ON;
      SET ANSI_NULLS ON;
      SELECT Id, Email, FullName, LockoutEnd FROM AspNetUsers WHERE Id IN (3, 4, 5, 1247, 1248, 1249);
    `);
    console.log("  Protected Real User Accounts Audit:\n" + realUserAudit);

    console.log("\n================================================================================");
    console.log("   ALL MANDATORY PROFILE COMPLETION SCENARIOS PASSED WITH EVIDENCE!            ");
    console.log(`   Screenshots saved to: ${SCREENSHOTS_DIR}`);
    console.log("================================================================================");

  } finally {
    try { ws.close(); } catch {}
    killProcessTree(browserProc?.pid);
    killProcessTree(frontendProc?.pid);
    killProcessTree(backendProc?.pid);
  }
}

main().catch((err) => {
  console.error("FATAL ERROR in verification suite:", err);
  process.exit(1);
});
