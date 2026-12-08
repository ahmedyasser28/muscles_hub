// Capture screenshots of Trainee views using Headless Edge via Chrome DevTools Protocol (CDP)

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9222;
const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";

function createMockJwt(claims, expiresInSeconds = 7200) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const payload = Buffer.from(JSON.stringify({ ...claims, exp })).toString("base64url");
  const signature = "mock_signature_for_testing";
  return `${header}.${payload}.${signature}`;
}

const traineeToken = createMockJwt({
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "101",
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": "athlete@muscleshub.com",
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": "Jane Athlete",
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "Trainee",
});

async function sendCdpCommand(ws, method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = Math.floor(Math.random() * 1000000);
    const handler = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.id === id) {
          ws.removeEventListener("message", handler);
          if (msg.error) {
            reject(new Error(msg.error.message));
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

async function capture() {
  console.log("Launching Edge in headless CDP mode...");
  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_trainee_cdp_" + Date.now());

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

  // Wait for remote debugging to be ready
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

  // Create target page
  const targetRes = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const target = await targetRes.json();
  const wsUrl = target.webSocketDebuggerUrl;

  const ws = new WebSocket(wsUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });

  // Enable Network and Page domains
  await sendCdpCommand(ws, "Network.enable");
  await sendCdpCommand(ws, "Page.enable");
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Inject session cookie
  await sendCdpCommand(ws, "Network.setCookie", {
    name: "mh_session",
    value: traineeToken,
    domain: "127.0.0.1",
    path: "/",
    httpOnly: true,
    secure: false,
    sameSite: "Lax",
  });

  const screenshots = [
    {
      name: "screenshot-home-styled.png",
      url: `${BASE_URL}/?lang=en`,
      desc: "Home Page (Metallic Night Styled)",
    },
    {
      name: "screenshot-trainee-en.png",
      url: `${BASE_URL}/trainee?lang=en`,
      desc: "Trainee Dashboard (English)",
    },
    {
      name: "screenshot-trainee-ar.png",
      url: `${BASE_URL}/trainee?lang=ar`,
      desc: "Trainee Dashboard (Arabic RTL)",
    },
    {
      name: "screenshot-assessments-en.png",
      url: `${BASE_URL}/trainee/nutrition/assessments?lang=en`,
      desc: "InBody Assessments & Biometrics (English)",
    },
    {
      name: "screenshot-assessments-ar.png",
      url: `${BASE_URL}/trainee/nutrition/assessments?lang=ar`,
      desc: "InBody Assessments & Biometrics (Arabic RTL)",
    },
    {
      name: "screenshot-calculations-en.png",
      url: `${BASE_URL}/trainee/nutrition/calculations?lang=en`,
      desc: "Prescribed Nutrition Calculations (English)",
    },
    {
      name: "screenshot-calculations-ar.png",
      url: `${BASE_URL}/trainee/nutrition/calculations?lang=ar`,
      desc: "Prescribed Nutrition Calculations (Arabic RTL)",
    },
    {
      name: "screenshot-nutrition-plans-en.png",
      url: `${BASE_URL}/trainee/nutrition/plans?lang=en`,
      desc: "Prescribed Nutrition Plans (English)",
    },
    {
      name: "screenshot-nutrition-plans-ar.png",
      url: `${BASE_URL}/trainee/nutrition/plans?lang=ar`,
      desc: "Prescribed Nutrition Plans (Arabic RTL)",
    },
    {
      name: "screenshot-food-intake-en.png",
      url: `${BASE_URL}/trainee/nutrition/intake?lang=en`,
      desc: "Daily Food Intake Logger (English)",
    },
    {
      name: "screenshot-food-intake-ar.png",
      url: `${BASE_URL}/trainee/nutrition/intake?lang=ar`,
      desc: "Daily Food Intake Logger (Arabic RTL)",
    },
    {
      name: "screenshot-workouts-en.png",
      url: `${BASE_URL}/trainee/workouts?lang=en`,
      desc: "Workout Plans View (English)",
    },
    {
      name: "screenshot-workouts-ar.png",
      url: `${BASE_URL}/trainee/workouts?lang=ar`,
      desc: "Workout Plans View (Arabic RTL)",
    },
  ];

  for (const item of screenshots) {
    console.log(`Navigating to ${item.desc} at ${item.url}...`);
    await sendCdpCommand(ws, "Page.navigate", { url: item.url });
    // Wait for content render
    await new Promise((r) => setTimeout(r, 2000));

    const shot = await sendCdpCommand(ws, "Page.captureScreenshot", { format: "png" });
    const buffer = Buffer.from(shot.data, "base64");

    const outPath1 = path.join(ARTIFACT_DIR, item.name);
    const outPath2 = path.join(process.cwd(), "public", item.name);

    fs.writeFileSync(outPath1, buffer);
    fs.writeFileSync(outPath2, buffer);
    console.log(`Saved screenshot to ${outPath1} (${buffer.length} bytes)`);
  }

  ws.close();
  edgeProcess.kill();
  console.log("All screenshots captured successfully!");
}

capture().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
