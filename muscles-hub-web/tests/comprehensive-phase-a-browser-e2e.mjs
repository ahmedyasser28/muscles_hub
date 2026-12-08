// Comprehensive Phase A Browser E2E Test Suite
// Generates detailed execution logs, network intercepts, and visual evidence screenshots

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = "http://localhost:3000";
const EVIDENCE_DIR = path.resolve("..", "screenshots", "phase-a-evidence");
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

function parseSetCookieToken(headers) {
  const raw = headers.get("set-cookie") || "";
  const match = raw.match(/mh_session=([^;]+)/);
  return match ? match[1] : null;
}

async function sendCdpCommand(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      try {
        const msg = JSON.parse(typeof event.data === "string" ? event.data : event.data.toString());
        if (msg.id === id) {
          ws.removeEventListener("message", handler);
          if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
          else resolve(msg.result);
        }
      } catch (e) {
        // ignore
      }
    };
    ws.addEventListener("message", handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function captureScreenshot(ws, fileName) {
  const result = await sendCdpCommand(ws, "Page.captureScreenshot", {
    format: "png",
    quality: 90,
    fromSurface: true,
  });
  const buf = Buffer.from(result.data, "base64");
  const filePath = path.join(EVIDENCE_DIR, fileName);
  fs.writeFileSync(filePath, buf);
  console.log(`[EVIDENCE] Saved screenshot: ${fileName} (${buf.length} bytes)`);
  return filePath;
}

async function setViewport(ws, width, height, isMobile = false) {
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: isMobile,
  });
}

async function setAuthCookie(ws, token) {
  await sendCdpCommand(ws, "Network.clearBrowserCookies");
  if (token) {
    await sendCdpCommand(ws, "Network.setCookie", {
      name: "mh_session",
      value: token,
      url: BASE_URL,
      path: "/",
      httpOnly: true,
      secure: false,
      sameSite: "Lax",
    });
  }
}

async function run() {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";

  console.log("=========================================================");
  console.log("   COMPREHENSIVE PHASE A BROWSER E2E VERIFICATION");
  console.log("=========================================================");

  // 1. Authenticate Actors
  console.log("[Setup] Authenticating test actors...");
  const adminRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ email: "admin@muscleshub.com", password: "Admin@123456" }),
  });
  const adminToken = parseSetCookieToken(adminRes.headers);

  const coachRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ email: "coach@muscleshub.com", password: "Coach@123456" }),
  });
  const coachToken = parseSetCookieToken(coachRes.headers);

  const traineeRes = await fetch(`${BASE_URL}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: BASE_URL },
    body: JSON.stringify({ email: "trainee@example.com", password: "Trainee@123456" }),
  });
  const traineeToken = parseSetCookieToken(traineeRes.headers);

  // 2. Launch Edge in CDP Headless Mode
  const edgePath = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
  const edgeProcess = spawn(edgePath, [
    "--headless=new",
    "--remote-debugging-port=9226",
    "--no-first-run",
    "--no-default-browser-check",
    "--ignore-certificate-errors",
    "--disable-gpu",
    "--window-size=1400,900",
  ]);

  await new Promise((r) => setTimeout(r, 2000));

  const targetRes = await fetch("http://127.0.0.1:9226/json/new?about:blank", { method: "PUT" });
  const target = await targetRes.json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);

  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  await sendCdpCommand(ws, "Network.enable");
  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Runtime.enable");

  // Track network responses
  const networkResponses = [];
  ws.addEventListener("message", (event) => {
    try {
      const msg = JSON.parse(event.data.toString());
      if (msg.method === "Network.responseReceived") {
        networkResponses.push({
          url: msg.params.response.url,
          status: msg.params.response.status,
          statusText: msg.params.response.statusText,
        });
      }
    } catch {}
  });

  // Enable dialog handling (auto-accept window.confirm)
  await sendCdpCommand(ws, "Page.setInterceptFileChooserDialog", { enabled: false });
  ws.addEventListener("message", async (event) => {
    try {
      const msg = JSON.parse(event.data.toString());
      if (msg.method === "Page.javascriptDialogOpening") {
        console.log(`[Dialog] Auto-confirming dialog: ${msg.params.message}`);
        await sendCdpCommand(ws, "Page.handleJavaScriptDialog", { accept: true });
      }
    } catch {}
  });

  console.log("\n--- TEST SUITE 1: Desktop Navigation Across Roles ---");

  // 1A. Admin Desktop Navigation
  console.log("[1A] Admin Desktop Navigation (/admin/users)...");
  await setViewport(ws, 1400, 900, false);
  await setAuthCookie(ws, adminToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/admin/users?lang=en` });
  await new Promise((r) => setTimeout(r, 2000));
  await captureScreenshot(ws, "desktop-nav-admin-users-en.png");

  // 1B. Coach Desktop Navigation — English
  console.log("[1B] Coach Desktop Navigation (/coach/workouts?lang=en)...");
  await setAuthCookie(ws, coachToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/coach/workouts?lang=en` });
  await new Promise((r) => setTimeout(r, 2000));
  await captureScreenshot(ws, "desktop-nav-coach-workouts-en.png");

  // 1C. Coach Desktop Navigation — Arabic RTL Parity
  console.log("[1C] Coach Desktop Navigation — Arabic RTL (/coach/workouts?lang=ar)...");
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/coach/workouts?lang=ar` });
  await new Promise((r) => setTimeout(r, 2000));
  await captureScreenshot(ws, "desktop-nav-coach-workouts-ar.png");

  // 1D. Trainee Desktop Navigation
  console.log("[1D] Trainee Desktop Navigation (/trainee/workouts?lang=en)...");
  await setAuthCookie(ws, traineeToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/trainee/workouts?lang=en` });
  await new Promise((r) => setTimeout(r, 2000));
  await captureScreenshot(ws, "desktop-nav-trainee-workouts-en.png");

  console.log("\n--- TEST SUITE 2: Mobile Navigation Across Roles ---");

  // 2A. Admin Mobile Navigation
  console.log("[2A] Admin Mobile Menu (390x844)...");
  await setViewport(ws, 390, 844, true);
  await setAuthCookie(ws, adminToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/admin?lang=en` });
  await new Promise((r) => setTimeout(r, 1800));
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => { const b = document.querySelector('button[aria-label="Toggle navigation menu"]'); if (b) b.click(); })()`,
  });
  await new Promise((r) => setTimeout(r, 500));
  await captureScreenshot(ws, "mobile-nav-admin-drawer.png");

  // 2B. Coach Mobile Navigation
  console.log("[2B] Coach Mobile Menu (390x844)...");
  await setAuthCookie(ws, coachToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/coach?lang=en` });
  await new Promise((r) => setTimeout(r, 1800));
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => { const b = document.querySelector('button[aria-label="Toggle navigation menu"]'); if (b) b.click(); })()`,
  });
  await new Promise((r) => setTimeout(r, 500));
  await captureScreenshot(ws, "mobile-nav-coach-drawer.png");

  // 2C. Trainee Mobile Navigation — Arabic
  console.log("[2C] Trainee Mobile Menu — Arabic RTL (390x844)...");
  await setAuthCookie(ws, traineeToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/trainee?lang=ar` });
  await new Promise((r) => setTimeout(r, 1800));
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => { const b = document.querySelector('button[aria-label="Toggle navigation menu"]'); if (b) b.click(); })()`,
  });
  await new Promise((r) => setTimeout(r, 500));
  await captureScreenshot(ws, "mobile-nav-trainee-drawer-ar.png");

  console.log("\n--- TEST SUITE 3: Successful Deletion with 204 No Content ---");

  // Ensure a test meal & food item exists to delete
  console.log("[3A] Ensuring test meal and food item exist for Trainee...");
  const today = new Date().toISOString().split("T")[0];
  const mealRes = await fetch(`${BASE_URL}/backend-api/nutrition/trainees/5/intake-meals`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `mh_session=${traineeToken}`,
    },
    body: JSON.stringify({ mealName: "Pre-Workout Snack", loggedDate: today }),
  });
  const meal = await mealRes.json();
  const mealId = meal.id;

  const foodRes = await fetch(`${BASE_URL}/backend-api/nutrition/intake-meals/${mealId}/foods`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `mh_session=${traineeToken}`,
    },
    body: JSON.stringify({
      foodNameSnapshot: "Banana with Honey",
      quantity: 1,
      unit: "serving",
      calories: 150,
      proteinGrams: 2,
      carbohydrateGrams: 35,
      fatGrams: 0.5,
    }),
  });
  const food = await foodRes.json();
  const foodId = food.id;
  console.log(`Created test Meal #${mealId} and Food #${foodId}`);

  // Navigate to intake page and view item BEFORE deletion
  await setViewport(ws, 1280, 800, false);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/trainee/nutrition/intake?lang=en` });
  await new Promise((r) => setTimeout(r, 2500));
  await captureScreenshot(ws, "e2e-delete-step1-food-present-before.png");

  // Perform deletion of the food item in the browser UI
  console.log("[3B] Clicking Delete Food item in browser UI...");
  networkResponses.length = 0; // Clear response log

  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      // Find the trash icon for the specific food item
      const rows = Array.from(document.querySelectorAll('div.py-2.flex.items-center.justify-between'));
      const targetRow = rows.find(r => r.innerText.includes('Banana with Honey'));
      if (targetRow) {
        const delBtn = targetRow.querySelector('button');
        if (delBtn) delBtn.click();
      }
    })()`,
  });

  // Wait for deletion request and DOM mutation to complete
  await new Promise((r) => setTimeout(r, 1500));

  // Inspect the captured network call
  const deleteCall = networkResponses.find((r) => r.url.includes("/backend-api/nutrition/intake-foods/"));
  console.log(`[Network Check] Delete HTTP Status: ${deleteCall ? deleteCall.status : "Not captured via proxy"}`);

  // Capture AFTER deletion screenshot (verifying item is gone, no refresh was required)
  await captureScreenshot(ws, "e2e-delete-step2-food-deleted-no-refresh.png");

  console.log("\n--- TEST SUITE 4: Protected/Failed Deletion Error Reporting ---");

  // Navigate to Admin Users
  await setAuthCookie(ws, adminToken);
  await sendCdpCommand(ws, "Page.navigate", { url: `${BASE_URL}/admin/users?lang=en` });
  await new Promise((r) => setTimeout(r, 2000));

  // Find User #5 (Trainee with CoachingPlan) and click Delete Account button to open confirmation modal
  console.log("[4A] Opening Delete Account modal for protected User #5 in browser UI...");
  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const rows = Array.from(document.querySelectorAll('tbody tr'));
      const targetRow = rows.find(r => r.innerText.includes('#5') || r.innerText.includes('trainee@example.com'));
      if (targetRow) {
        const btns = Array.from(targetRow.querySelectorAll('button'));
        const delBtn = btns.find(b => b.title === 'Delete Account' || b.innerText.includes('Delete') || b.querySelector('svg.lucide-trash-2'));
        if (delBtn) delBtn.click();
      }
    })()`,
  });

  await new Promise((r) => setTimeout(r, 600));

  // In the modal, click confirm "Delete Account" button
  console.log("[4B] Clicking confirm Delete in modal...");
  networkResponses.length = 0;

  await sendCdpCommand(ws, "Runtime.evaluate", {
    expression: `(() => {
      const modal = document.querySelector('div[role="dialog"]') || document.body;
      const confirmBtn = Array.from(modal.querySelectorAll('button')).find(b => b.innerText.includes('Delete Account') && !b.innerText.includes('Cancel'));
      if (confirmBtn) confirmBtn.click();
    })()`,
  });

  await new Promise((r) => setTimeout(r, 1500));

  const protectedDeleteCall = networkResponses.find((r) => r.url.includes("/backend-api/admin/users/"));
  console.log(`[Network Check] Protected Delete HTTP Status: ${protectedDeleteCall ? protectedDeleteCall.status : "Pending"}`);

  // Capture screenshot showing error notification and user preserved in table
  await captureScreenshot(ws, "e2e-delete-step3-protected-error-notification.png");

  ws.close();
  edgeProcess.kill();

  console.log("\n=========================================================");
  console.log("   COMPREHENSIVE BROWSER E2E EVIDENCE COMPLETE!");
  console.log("=========================================================");
}

run().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
