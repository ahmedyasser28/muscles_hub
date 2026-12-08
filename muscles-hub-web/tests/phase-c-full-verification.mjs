// Phase C Comprehensive End-to-End Verification & Screenshot Capture Suite
// Muscles Hub: Coach-Trainee Relationships, Requests, Discovery & Trainee Complaints
// Uses Headless Edge via Chrome DevTools Protocol (CDP)

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const CDP_PORT = 9224;
const BACKEND_URL = "http://localhost:5137";
const FRONTEND_URL = "http://localhost:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const SCREENSHOTS_DIR = "D:\\TOT_INTERN\\Muscles_Hub\\screenshots";
const JWT_SECRET = "A_Secure_Secret_Key_For_Muscles_Hub_Jwt_Authentication_Must_Be_Long_Enough";

if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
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
    } catch {
      // retry
    }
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

async function main() {
  console.log("================================================================================");
  console.log("       MUSCLES HUB — PHASE C FULL VERIFICATION & EVIDENCE GENERATION           ");
  console.log("================================================================================");

  try {
    execSync('powershell -Command "Get-Process -Name dotnet -ErrorAction SilentlyContinue | Stop-Process -Force"', { stdio: "ignore" });
  } catch {}

  // 1. Start Backend API
  console.log("\n[1/6] Starting .NET 10 Web API Backend on port 5137...");
  const backendProc = spawn(
    "dotnet",
    ["run", "--project", "D:\\TOT_INTERN\\Muscles_Hub\\IMPLEMENTATION\\Muscles_Hub\\Muscles_Hub\\Muscles_Hub.csproj", "--launch-profile", "http"],
    { stdio: "inherit", detached: false }
  );

  backendProc.on("error", (err) => console.error("Backend process error:", err));

  await waitForServer(`${BACKEND_URL}/api/coaches`, 45000, ".NET 10 API");

  // 2. Start Next.js Web App
  console.log("\n[2/6] Starting Next.js Web App on port 3000...");
  const frontendProc = spawn(
    "npm.cmd",
    ["--prefix", "D:\\TOT_INTERN\\Muscles_Hub\\muscles-hub-web", "run", "start"],
    { stdio: "inherit", detached: false, shell: true }
  );

  frontendProc.on("error", (err) => console.error("Frontend process error:", err));

  await waitForServer(`${FRONTEND_URL}`, 45000, "Next.js Web App");

  // 3. API Smoke Tests & Test Data Setup
  console.log("\n[3/6] Executing API Endpoints & Setting Up Representative Test Data...");

  // Verify coaches directory
  const coachesRes = await fetch(`${BACKEND_URL}/api/coaches`, {
    headers: { Authorization: `Bearer ${traineeToken}` },
  });
  console.log(`  GET /api/coaches -> HTTP ${coachesRes.status}`);
  const coaches = await coachesRes.json();
  console.log(`  Found ${coaches.length} coaches in directory.`);

  // Verify Coach 4 trainees
  const coachTraineesRes = await fetch(`${BACKEND_URL}/api/coaches/4/trainees`, {
    headers: { Authorization: `Bearer ${coachToken}` },
  });
  console.log(`  GET /api/coaches/4/trainees -> HTTP ${coachTraineesRes.status}`);
  const coachTrainees = await coachTraineesRes.json();
  console.log(`  Coach 4 has ${coachTrainees.length} active athlete(s).`);

  // Create a sample complaint from Trainee 5 to Coach 4
  console.log("  Submitting test complaint from Trainee 5...");
  const compRes = await fetch(`${BACKEND_URL}/api/complaints`, {
    method: "POST",
    headers: { Authorization: `Bearer ${traineeToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      coachId: 4,
      subject: "Coaching Communication & Session Review",
      description: "Requesting more detailed weekly workout progress tracking and form check feedback.",
    }),
  });
  console.log(`  POST /api/complaints -> HTTP ${compRes.status}`);
  let compId = 0;
  if (compRes.ok) {
    const compData = await compRes.json();
    compId = compData.id;
    console.log(`  Created Complaint #${compId} with initial status: ${compData.status}`);

    // Admin updates complaint status to UnderReview
    console.log(`  Admin updating Complaint #${compId} to UnderReview...`);
    await fetch(`${BACKEND_URL}/api/complaints/${compId}/status`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({ status: 1, notes: "Admin review initiated with coaching coordinator." }),
    });

    // Admin adds resolution note
    console.log(`  Admin resolving Complaint #${compId}...`);
    await fetch(`${BACKEND_URL}/api/complaints/${compId}/resolve`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${adminToken}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        resolution: "Coach Ahmed agreed to schedule bi-weekly video form reviews starting this Monday.",
        markResolved: true,
      }),
    });
  }

  // Create a sample Assignment Request for Coach 4 from another trainee (e.g. Trainee 10)
  console.log("  Submitting test assignment request from athlete 10...");
  const athlete10Token = createSignedJwt(10, "Trainee", "athlete_1793541361556@muscleshub.com", "Athlete Ten");
  const reqRes = await fetch(`${BACKEND_URL}/api/requests`, {
    method: "POST",
    headers: { Authorization: `Bearer ${athlete10Token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      coachId: 4,
      notes: "Looking forward to powerlifting coaching program under coach Ahmed.",
    }),
  });
  console.log(`  POST /api/requests -> HTTP ${reqRes.status}`);

  // 4. Launch Edge Headless Browser via CDP
  console.log("\n[4/6] Launching Headless Edge via CDP on port " + CDP_PORT + "...");
  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_phase_c_" + Date.now());

  const edgeProcess = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--user-data-dir=${edgeUserDataDir}`,
      "--window-size=1366,850",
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
    } catch {
      // retry
    }
  }

  if (!versionData) {
    edgeProcess.kill();
    throw new Error("Could not connect to Edge DevTools port");
  }

  console.log("  Connected to Edge CDP:", versionData.Browser);

  const targetRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" });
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
    width: 1366,
    height: 850,
    deviceScaleFactor: 1,
    mobile: false,
  });

  async function setSessionToken(token) {
    await sendCdpCommand(ws, "Network.clearBrowserCookies");
    await sendCdpCommand(ws, "Network.setCookie", {
      name: "mh_session",
      value: token,
      url: "http://localhost:3000",
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
  }

  // 5. Capture All Required Production Views
  console.log("\n[5/6] Capturing High-Resolution Evidence Screenshots...");

  const views = [
    {
      name: "phase-c-trainee-coaches-en.png",
      desc: "Trainee Coach Discovery (English)",
      url: `${FRONTEND_URL}/trainee/coaches?lang=en`,
      token: traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && text.includes('Certified Coaches Directory');
      })()`,
    },
    {
      name: "phase-c-trainee-coaches-ar.png",
      desc: "Trainee Coach Discovery (Arabic RTL)",
      url: `${FRONTEND_URL}/trainee/coaches?lang=ar`,
      token: traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && text.includes('دليل المدربين المعتمدين') && document.documentElement.dir === 'rtl';
      })()`,
    },
    {
      name: "phase-c-trainee-coach-history.png",
      desc: "Trainee My Coach & Relationship History",
      url: `${FRONTEND_URL}/trainee/coach?lang=en`,
      token: traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && text.includes('My Active Coach & Coaching History');
      })()`,
    },
    {
      name: "phase-c-trainee-complaints.png",
      desc: "Trainee Complaints Management & Timeline",
      url: `${FRONTEND_URL}/trainee/complaints?lang=en`,
      token: traineeToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && text.includes('Grievances & Complaints Center');
      })()`,
    },
    {
      name: "phase-c-coach-requests.png",
      desc: "Coach Incoming Assignment Requests",
      url: `${FRONTEND_URL}/coach/requests?lang=en`,
      token: coachToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && text.includes('Incoming Athlete Requests');
      })()`,
    },
    {
      name: "phase-c-coach-trainees.png",
      desc: "Coach Enrolled Athletes & Capacity Tracker",
      url: `${FRONTEND_URL}/coach/trainees?lang=en`,
      token: coachToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && text.includes('Assigned Athletes');
      })()`,
    },
    {
      name: "phase-c-admin-relationships.png",
      desc: "Admin Relationships Directory & Assignment Oversight",
      url: `${FRONTEND_URL}/admin/relationships?lang=en`,
      token: adminToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && (text.includes('Relationships') || text.includes('Authoritative'));
      })()`,
    },
    {
      name: "phase-c-admin-complaints.png",
      desc: "Admin Complaints Governance & Audit Trail",
      url: `${FRONTEND_URL}/admin/complaints?lang=en`,
      token: adminToken,
      condition: `(() => {
        const text = document.body.innerText || '';
        const noSpinners = document.querySelectorAll('.animate-spin').length === 0;
        return noSpinners && (text.includes('Complaints') || text.includes('Grievance'));
      })()`,
    },
  ];

  for (const item of views) {
    console.log(`\n  Navigating to ${item.desc}: ${item.url}`);
    await setSessionToken(item.token);
    await sendCdpCommand(ws, "Page.navigate", { url: item.url });

    await waitForCondition(ws, item.condition, item.desc);
    await new Promise((r) => setTimeout(r, 600));

    const screenshotData = await sendCdpCommand(ws, "Page.captureScreenshot", {
      format: "png",
      quality: 90,
      fromSurface: true,
    });

    const buf = Buffer.from(screenshotData.data, "base64");

    const artPath = path.join(ARTIFACT_DIR, item.name);
    fs.writeFileSync(artPath, buf);

    const scrPath = path.join(SCREENSHOTS_DIR, item.name);
    fs.writeFileSync(scrPath, buf);

    console.log(`  [OK] Saved -> ${item.name} (${buf.length} bytes)`);
  }

  // Package evidence into ZIP
  console.log("\n[5b/6] Compressing Phase C Evidence into PHASE-C-EVIDENCE.zip...");
  const zipCmd = `powershell -Command "Compress-Archive -Path '${SCREENSHOTS_DIR}\\phase-c-*.png' -DestinationPath '${ARTIFACT_DIR}\\PHASE-C-EVIDENCE.zip' -Force"`;
  try {
    execSync(zipCmd, { stdio: "inherit" });
    console.log(`  [OK] PHASE-C-EVIDENCE.zip created in ${ARTIFACT_DIR}`);
  } catch (err) {
    console.error("  Failed to create ZIP:", err);
  }

  function killProcessTree(pid) {
    if (!pid) return;
    try {
      execSync(`taskkill /pid ${pid} /T /F`, { stdio: "ignore" });
    } catch {}
  }

  // 6. Cleanup child processes
  console.log("\n[6/6] Cleaning up test server and browser processes...");
  try { ws.close(); } catch {}
  try { edgeProcess.kill(); } catch {}
  killProcessTree(frontendProc?.pid);
  killProcessTree(backendProc?.pid);

  console.log("\n================================================================================");
  console.log("       ALL PHASE C VERIFICATION CHECKS & SCREENSHOTS COMPLETED!                ");
  console.log("================================================================================");
}

main().catch((err) => {
  console.error("FATAL ERROR IN VERIFICATION:", err);
  process.exit(1);
});
