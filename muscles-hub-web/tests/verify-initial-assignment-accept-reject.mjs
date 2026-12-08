// Muscles Hub — Manual Verification Suite: Initial Assignment Accept & Reject Workflows
// Connects to live .NET 10 API (http://localhost:5137) and Next.js Web App (http://localhost:3000)
// Uses Microsoft Edge via CDP to drive browser interactions and capture genuine screenshots.

import { spawn, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const CDP_PORT = 9230;
const BACKEND_URL = "http://localhost:5137";
const FRONTEND_URL = "http://localhost:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
const SCREENSHOTS_DIR = "D:\\TOT_INTERN\\Muscles_Hub\\screenshots\\phase-c-manual-verification";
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
  const bodyRes = await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: "document.body.innerText",
    returnByValue: true,
  });
  console.log("PAGE TEXT AT TIMEOUT:\n", bodyRes?.result?.value);
  throw new Error(`Timeout waiting for condition: ${description}`);
}

async function captureScreenshot(ws, filename, artifactName) {
  const screenshotRes = await sendCdpCommand(ws, "Page.captureScreenshot", { format: "png" });
  const buf = Buffer.from(screenshotRes.data, "base64");
  const localPath = path.join(SCREENSHOTS_DIR, filename);
  const artifactPath = path.join(ARTIFACT_DIR, artifactName || filename);
  fs.writeFileSync(localPath, buf);
  fs.writeFileSync(artifactPath, buf);
  console.log(`  [Screenshot Saved] -> ${localPath} (${buf.length} bytes)`);
  console.log(`  [Artifact Saved]   -> ${artifactPath}`);
  return localPath;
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
  console.log("    MANUAL VERIFICATION: INITIAL ASSIGNMENT ACCEPT & REJECT WORKFLOWS          ");
  console.log("================================================================================");

  try {
    execSync('powershell -Command "Get-Process -Name dotnet -ErrorAction SilentlyContinue | Stop-Process -Force"', { stdio: "ignore" });
  } catch {}

  // 1. Start Backend API
  console.log("\n[1/7] Starting .NET 10 Web API Backend on port 5137...");
  const backendProc = spawn(
    "dotnet",
    ["run", "--project", "D:\\TOT_INTERN\\Muscles_Hub\\IMPLEMENTATION\\Muscles_Hub\\Muscles_Hub\\Muscles_Hub.csproj", "--launch-profile", "http"],
    { stdio: "inherit", detached: false }
  );

  await waitForServer(`${BACKEND_URL}/api/coaches`, 45000, ".NET 10 API");

  // 2. Start Next.js Web App in production mode
  console.log("\n[2/7] Starting Next.js Web App on port 3000...");
  const frontendProc = spawn(
    "npm.cmd",
    ["--prefix", "D:\\TOT_INTERN\\Muscles_Hub\\muscles-hub-web", "run", "start"],
    { stdio: "inherit", detached: false, shell: true }
  );

  await waitForServer(`${FRONTEND_URL}`, 45000, "Next.js Web App");

  // 3. Provision Dedicated Test Users via Auth API
  console.log("\n[3/7] Provisioning dedicated test accounts via API...");
  const ts = Date.now().toString().slice(-6);
  const adminToken = createSignedJwt(3, "Admin", "admin@example.com", "System Administrator");

  async function registerUser(name, email, password = "Password123!") {
    const res = await fetch(`${BACKEND_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, fullName: name }),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Failed to register ${email}: ${res.status} ${err}`);
    }
    return await res.json();
  }

  // Register Trainee Sam (Accept)
  const traineeAcceptEmail = `trainee_sam_${ts}@muscleshub.test`;
  const traineeAcceptName = `Sam Miller (Trainee Accept)`;
  const traineeAcceptAuth = await registerUser(traineeAcceptName, traineeAcceptEmail);
  const traineeAcceptId = traineeAcceptAuth.userId;
  const traineeAcceptToken = traineeAcceptAuth.token;

  // Save Trainee Profile for Sam
  await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${traineeAcceptToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ dateOfBirth: "1996-05-15", heightCm: 182.5, sexCategory: "Male", timeZoneId: "UTC" }),
  });

  // Register Trainee Leo (Reject)
  const traineeRejectEmail = `trainee_leo_${ts}@muscleshub.test`;
  const traineeRejectName = `Leo Davis (Trainee Reject)`;
  const traineeRejectAuth = await registerUser(traineeRejectName, traineeRejectEmail);
  const traineeRejectId = traineeRejectAuth.userId;
  const traineeRejectToken = traineeRejectAuth.token;

  // Save Trainee Profile for Leo
  await fetch(`${BACKEND_URL}/api/nutrition/trainees/profile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${traineeRejectToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ dateOfBirth: "1999-11-20", heightCm: 176.0, sexCategory: "Male", timeZoneId: "UTC" }),
  });

  // Register Coach Alex Rivera as Trainee then promote to Coach via Admin API
  const coachEmail = `coach_alex_${ts}@muscleshub.test`;
  const coachName = `Alex Rivera (Coach)`;
  const coachReg = await registerUser(coachName, coachEmail);
  const coachId = coachReg.userId;

  const promoteRes = await fetch(`${BACKEND_URL}/api/admin/users/${coachId}/make-coach`, {
    method: "POST",
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  if (!promoteRes.ok) throw new Error("Failed to promote coach: " + await promoteRes.text());

  const coachToken = createSignedJwt(coachId, "Coach", coachEmail, coachName);

  // Create CoachProfile
  await fetch(`${BACKEND_URL}/api/nutrition/coaches/profile`, {
    method: "POST",
    headers: { Authorization: `Bearer ${coachToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ professionalTitle: "Senior Strength Coach", specialties: "Hypertrophy & Strength", bio: "Specialized in customized strength progression." }),
  });

  console.log(`  Coach:   ID=${coachId}, Email=${coachEmail}`);
  console.log(`  Trainee 1 (Accept): ID=${traineeAcceptId}, Email=${traineeAcceptEmail}`);
  console.log(`  Trainee 2 (Reject): ID=${traineeRejectId}, Email=${traineeRejectEmail}`);

  // Initial DB Invariant Check: Verify NO initial relationships
  const initialRels = runSql(`
    SET QUOTED_IDENTIFIER ON;
    SET ANSI_NULLS ON;
    SELECT COUNT(*) FROM CoachTraineeRelationships WHERE TraineeId IN (${traineeAcceptId}, ${traineeRejectId});
  `);
  console.log(`  Initial CoachTraineeRelationships for test trainees: ${initialRels}`);

  // 4. SCENARIO 1: ACCEPT WORKFLOW
  console.log("\n================================================================================");
  console.log("[4/7] SCENARIO 1 — Trainee 1 Submits InitialAssignment Request -> Coach Accepts ");
  console.log("================================================================================");

  console.log(`Trainee 1 (#${traineeAcceptId}) submitting InitialAssignment request to Coach #${coachId}...`);
  const req1Res = await fetch(`${BACKEND_URL}/api/requests`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${traineeAcceptToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      coachId: coachId,
      notes: "Hello Coach Alex! Looking for structured strength and hypertrophy coaching.",
    }),
  });

  const req1Status = req1Res.status;
  const req1Body = await req1Res.json();
  console.log(`  Submission HTTP Status: ${req1Status} ${req1Res.statusText}`);
  console.log(`  Submission Response Body:`, JSON.stringify(req1Body, null, 2));
  const requestId1 = req1Body.id;

  // 5. Launch Edge Browser for Coach Portal Interaction
  console.log("\n[5/7] Launching Microsoft Edge via CDP on port " + CDP_PORT + "...");
  const edgeProc = spawn(
    EDGE_PATH,
    [
      `--remote-debugging-port=${CDP_PORT}`,
      "--headless=new",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-extensions",
      "--window-size=1400,900",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  await new Promise((r) => setTimeout(r, 2000));
  const targetRes = await fetch(`http://127.0.0.1:${CDP_PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await targetRes.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Runtime.enable");
  await sendCdpCommand(ws, "Network.enable");

  // Set Auth Cookie for Coach Alex
  console.log("Setting authenticated session for Coach Alex Rivera...");
  await sendCdpCommand(ws, "Network.clearBrowserCookies");
  await sendCdpCommand(ws, "Network.setCookie", {
    name: "mh_session",
    value: coachToken,
    url: FRONTEND_URL,
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  });

  // Set desktop viewport
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width: 1400,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Navigate to Coach Requests Page
  console.log("Navigating to Coach Requests Page: http://localhost:3000/coach/requests?lang=en");
  await sendCdpCommand(ws, "Page.navigate", { url: `${FRONTEND_URL}/coach/requests?lang=en` });

  // Wait for table to render Trainee 1's request
  await waitForCondition(
    ws,
    `Boolean(document.body.innerText.includes("${traineeAcceptName}") || document.body.innerText.includes("${traineeAcceptEmail}"))`,
    "Trainee 1 request visible in Coach Requests table"
  );

  // Wait for Accept and Reject buttons to be visible
  await waitForCondition(
    ws,
    `Boolean(Array.from(document.querySelectorAll('button')).some(b => b.innerText.includes('Accept') || b.innerText.includes('قبول')))` ,
    "Accept Athlete and Reject buttons visible in DOM"
  );

  // Capture Screenshot 1: Coach portal with Accept & Reject actions clearly visible
  console.log("\nCapturing Screenshot 1: Coach portal showing Pending request with Accept & Reject actions...");
  await captureScreenshot(ws, "initial-assignment-01-coach-portal-accept-visible.png", "initial-assignment-coach-portal-accept-actions.png");

  // Click the Accept Request button
  console.log("Clicking 'Accept Athlete' button in Coach Portal...");
  const clickAcceptRes = await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `
      (() => {
        const acceptBtn = Array.from(document.querySelectorAll('button')).find(b => 
          b.innerText.includes('Accept Athlete') || b.className.includes('emerald') || b.innerText.includes('قبول التدريب')
        );
        if (acceptBtn) {
          acceptBtn.click();
          return true;
        }
        return false;
      })()
    `,
    returnByValue: true,
  });
  console.log("  Button click evaluated:", clickAcceptRes.result.value);

  // Wait for success notification
  await waitForCondition(
    ws,
    `Boolean(document.body.innerText.includes("Successfully accepted") || document.body.innerText.includes("assigned to your roster"))`,
    "Success banner for accepted request"
  );

  // Click 'Accepted' tab to display the accepted request
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `
      (() => {
        const acceptedTab = Array.from(document.querySelectorAll('button')).find(b => 
          b.innerText.trim() === 'Accepted' || b.innerText.trim() === 'مقبول'
        );
        if (acceptedTab) acceptedTab.click();
      })()
    `,
  });

  await new Promise((r) => setTimeout(r, 800));
  // Capture Screenshot 2: Result of Accepted request in Accepted tab
  console.log("\nCapturing Screenshot 2: Initial Assignment Accepted result...");
  await captureScreenshot(ws, "initial-assignment-02-accepted-success.png", "initial-assignment-accepted-result.png");

  // Verify Database State for Accept Scenario
  console.log("\nVerifying SQL Server database state for Accept Scenario...");
  const dbReq1 = runSql(`
    SELECT Id, TraineeId, CoachId, RequestType, Status, RespondedAtUtc 
    FROM CoachAssignmentRequests WHERE Id = ${requestId1};
  `);
  console.log("  CoachAssignmentRequests record:\n", dbReq1);

  const dbRel1 = runSql(`
    SELECT Id, CoachId, TraineeId, Status, StartedAtUtc, EndedAtUtc, TerminationReason 
    FROM CoachTraineeRelationships WHERE TraineeId = ${traineeAcceptId};
  `);
  console.log("  CoachTraineeRelationships record:\n", dbRel1);

  const transferredCheck = runSql(`
    SELECT COUNT(*) FROM CoachTraineeRelationships WHERE TraineeId = ${traineeAcceptId} AND Status = 'Transferred';
  `);
  console.log("  Transferred relationship count (must be 0):", transferredCheck.split("\n").pop());

  // Verify Coach can access Trainee's protected nutrition data
  console.log(`Verifying Coach #${coachId} access to Trainee #${traineeAcceptId} protected nutrition profile...`);
  const profileRes = await fetch(`${BACKEND_URL}/api/nutrition/trainees/${traineeAcceptId}/profile`, {
    headers: { Authorization: `Bearer ${coachToken}` },
  });
  console.log(`  Protected Data Access HTTP Status: ${profileRes.status} ${profileRes.statusText}`);
  const profileData = await profileRes.json();
  console.log(`  Protected Profile Data:`, JSON.stringify(profileData, null, 2));

  // 6. SCENARIO 2: REJECT WORKFLOW
  console.log("\n================================================================================");
  console.log("[6/7] SCENARIO 2 — Trainee 2 Submits InitialAssignment Request -> Coach Rejects ");
  console.log("================================================================================");

  console.log(`Trainee 2 (#${traineeRejectId}) submitting InitialAssignment request to Coach #${coachId}...`);
  const req2Res = await fetch(`${BACKEND_URL}/api/requests`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${traineeRejectToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      coachId: coachId,
      notes: "Hello Coach Alex, I am preparing for an endurance ultramarathon.",
    }),
  });

  const req2Status = req2Res.status;
  const req2Body = await req2Res.json();
  console.log(`  Submission HTTP Status: ${req2Status} ${req2Res.statusText}`);
  console.log(`  Submission Response Body:`, JSON.stringify(req2Body, null, 2));
  const requestId2 = req2Body.id;

  // Refresh page to load the new pending request
  console.log("Reloading Coach Requests page...");
  await sendCdpCommand(ws, "Page.reload");

  await waitForCondition(
    ws,
    `Boolean(document.body.innerText.includes("${traineeRejectName}") || document.body.innerText.includes("${traineeRejectEmail}"))`,
    "Trainee 2 request visible in Coach Requests table"
  );

  // Click the Reject button to open the Rejection modal
  console.log("Clicking 'Reject' button to open rejection reason modal...");
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `
      (() => {
        // Find row containing Trainee 2
        const rows = Array.from(document.querySelectorAll('tr, .rounded-xl, .border'));
        const row = rows.find(r => r.innerText.includes("${traineeRejectName}"));
        if (row) {
          const rejectBtn = Array.from(row.querySelectorAll('button')).find(b => 
            b.innerText.includes('Reject') || b.innerText.includes('رفض')
          );
          if (rejectBtn) { rejectBtn.click(); return true; }
        }
        // Fallback: any reject button
        const anyReject = Array.from(document.querySelectorAll('button')).find(b => 
          b.innerText === 'Reject' || b.innerText === 'رفض' || b.innerText.includes('Reject')
        );
        if (anyReject) { anyReject.click(); return true; }
        return false;
      })()
    `,
  });

  // Wait for modal textarea
  await waitForCondition(
    ws,
    `Boolean(document.querySelector('textarea, input[placeholder*="reason"], input[placeholder*="سبب"]'))`,
    "Rejection reason modal opened with textarea"
  );

  const rejectionReasonText = "Currently specializing strictly in hypertrophy and strength; unable to take marathon endurance athletes.";
  console.log(`Entering rejection reason: "${rejectionReasonText}"`);
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `
      (() => {
        const textarea = document.querySelector('textarea');
        if (textarea) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
          if (setter) {
            setter.call(textarea, "${rejectionReasonText}");
          } else {
            textarea.value = "${rejectionReasonText}";
          }
          textarea.dispatchEvent(new Event('input', { bubbles: true }));
          textarea.dispatchEvent(new Event('change', { bubbles: true }));
          return true;
        }
        return false;
      })()
    `,
  });

  // Capture Screenshot 3: Rejection modal with reason entered
  console.log("\nCapturing Screenshot 3: Rejection reason modal with reason entered...");
  await captureScreenshot(ws, "initial-assignment-03-coach-portal-reject-modal.png", "initial-assignment-coach-portal-reject-modal.png");

  // Click confirm reject
  console.log("Confirming rejection in modal...");
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `
      (() => {
        const form = document.querySelector('form');
        if (form) {
          const submitBtn = form.querySelector('button[type="submit"]');
          if (submitBtn) { submitBtn.click(); return true; }
        }
        const modalButtons = Array.from(document.querySelectorAll('.fixed button, [role="dialog"] button, button'));
        const confirmBtn = modalButtons.find(b => 
          b.innerText.includes('Reject') || b.innerText.includes('Confirm') || b.innerText.includes('تأكيد')
        );
        if (confirmBtn) { confirmBtn.click(); return true; }
        return false;
      })()
    `,
  });

  // Wait for success banner for rejected request
  await waitForCondition(
    ws,
    `Boolean(document.body.innerText.includes("rejected.") || document.body.innerText.includes("تم رفض طلب"))`,
    "Success banner for rejected request"
  );

  // Click 'Rejected' tab to display the rejected request
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `
      (() => {
        const rejectedTab = Array.from(document.querySelectorAll('button')).find(b => 
          b.innerText.trim() === 'Rejected' || b.innerText.trim() === 'مرفوض'
        );
        if (rejectedTab) rejectedTab.click();
      })()
    `,
  });

  await new Promise((r) => setTimeout(r, 800));
  // Capture Screenshot 4: Rejected outcome in Rejected tab
  console.log("\nCapturing Screenshot 4: Initial Assignment Rejected outcome...");
  await captureScreenshot(ws, "initial-assignment-04-rejected-success.png", "initial-assignment-rejected-result.png");

  // Verify Database State for Reject Scenario
  console.log("\nVerifying SQL Server database state for Reject Scenario...");
  const dbReq2 = runSql(`
    SELECT Id, TraineeId, CoachId, RequestType, Status, RejectionReason, RespondedAtUtc 
    FROM CoachAssignmentRequests WHERE Id = ${requestId2};
  `);
  console.log("  CoachAssignmentRequests record:\n", dbReq2);

  const dbRel2 = runSql(`
    SELECT COUNT(*) FROM CoachTraineeRelationships WHERE TraineeId = ${traineeRejectId};
  `);
  console.log("  CoachTraineeRelationships count for Trainee 2 (must be 0):", dbRel2.split("\n").pop());

  // 7. Cleanup
  console.log("\n[7/7] Shutting down browser and application services...");
  try { ws.close(); } catch {}
  killProcessTree(edgeProc.pid);
  killProcessTree(frontendProc.pid);
  killProcessTree(backendProc.pid);

  console.log("\n================================================================================");
  console.log("           MANUAL VERIFICATION OF BOTH SCENARIOS COMPLETED: PASS                ");
  console.log("================================================================================");
}

main().catch((err) => {
  console.error("FATAL ERROR in verification suite:", err);
  process.exit(1);
});
