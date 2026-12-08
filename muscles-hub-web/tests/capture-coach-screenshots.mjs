// Capture screenshots of Coach views using Headless Edge via Chrome DevTools Protocol (CDP)

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9223;
const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";
const ARTIFACT_DIR = "C:\\Users\\IT\\.gemini\\antigravity\\brain\\452c9c5d-3ba3-479f-b6c0-f4a3540bae0a";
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

const coachToken = createSignedJwt(501, "Coach", "coach.alex@muscleshub.com", "Alex Commander");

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
  console.log("Launching Edge in headless CDP mode on port " + PORT + "...");
  const edgeUserDataDir = path.join(process.env.TEMP || "C:\\tmp", "edge_coach_cdp_" + Date.now());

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
  await sendCdpCommand(ws, "Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });

  // Inject session cookie for 127.0.0.1 and localhost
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
    {
      name: "screenshot-coach-dashboard-en.png",
      url: `${BASE_URL}/coach?lang=en`,
      desc: "Coach Dashboard (English)",
    },
    {
      name: "screenshot-coach-dashboard-ar.png",
      url: `${BASE_URL}/coach?lang=ar`,
      desc: "Coach Dashboard (Arabic RTL)",
    },
    {
      name: "screenshot-coach-trainees-en.png",
      url: `${BASE_URL}/coach/trainees?lang=en`,
      desc: "Assigned Athletes (English)",
    },
    {
      name: "screenshot-coach-trainees-ar.png",
      url: `${BASE_URL}/coach/trainees?lang=ar`,
      desc: "Assigned Athletes (Arabic RTL)",
    },
    {
      name: "screenshot-coach-workouts-en.png",
      url: `${BASE_URL}/coach/workouts?lang=en`,
      desc: "Coaching Plans (English)",
    },
    {
      name: "screenshot-coach-workouts-ar.png",
      url: `${BASE_URL}/coach/workouts?lang=ar`,
      desc: "Coaching Plans (Arabic RTL)",
    },
    {
      name: "screenshot-coach-exercises-en.png",
      url: `${BASE_URL}/coach/exercises?lang=en`,
      desc: "Exercise Library (English)",
    },
    {
      name: "screenshot-coach-exercises-ar.png",
      url: `${BASE_URL}/coach/exercises?lang=ar`,
      desc: "Exercise Library (Arabic RTL)",
    },
    {
      name: "screenshot-coach-assessments-en.png",
      url: `${BASE_URL}/coach/nutrition/assessments?lang=en`,
      desc: "InBody Assessments Manager (English)",
    },
    {
      name: "screenshot-coach-assessments-ar.png",
      url: `${BASE_URL}/coach/nutrition/assessments?lang=ar`,
      desc: "InBody Assessments Manager (Arabic RTL)",
    },
    {
      name: "screenshot-coach-calculations-en.png",
      url: `${BASE_URL}/coach/nutrition/calculations?lang=en`,
      desc: "Authoritative Nutrition Calculations (English)",
    },
    {
      name: "screenshot-coach-calculations-ar.png",
      url: `${BASE_URL}/coach/nutrition/calculations?lang=ar`,
      desc: "Authoritative Nutrition Calculations (Arabic RTL)",
    },
    {
      name: "screenshot-coach-nutrition-plans-en.png",
      url: `${BASE_URL}/coach/nutrition/plans?lang=en`,
      desc: "Prescribed Nutrition Plans & Meals (English)",
    },
    {
      name: "screenshot-coach-nutrition-plans-ar.png",
      url: `${BASE_URL}/coach/nutrition/plans?lang=ar`,
      desc: "Prescribed Nutrition Plans & Meals (Arabic RTL)",
    },
    {
      name: "screenshot-coach-profile-en.png",
      url: `${BASE_URL}/coach/profile?lang=en`,
      desc: "Coach Credentials & Bio (English)",
    },
    {
      name: "screenshot-coach-profile-ar.png",
      url: `${BASE_URL}/coach/profile?lang=ar`,
      desc: "Coach Credentials & Bio (Arabic RTL)",
    },
  ];

  for (const item of screenshots) {
    console.log(`Navigating to ${item.url} for ${item.desc}...`);
    await sendCdpCommand(ws, "Page.navigate", { url: item.url });

    // Wait for load and rendering
    await new Promise((r) => setTimeout(r, 2000));

    // Capture screenshot
    const res = await sendCdpCommand(ws, "Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });

    const buffer = Buffer.from(res.data, "base64");
    const outPath = path.join(ARTIFACT_DIR, item.name);
    fs.writeFileSync(outPath, buffer);
    console.log(`Saved screenshot: ${outPath} (${buffer.length} bytes)`);
  }

  ws.close();
  edgeProcess.kill();
  console.log("All screenshots successfully captured!");
}

capture().catch((err) => {
  console.error("Screenshot capture failed:", err);
  process.exit(1);
});
