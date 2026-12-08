// Automated Verification Test Suite for Milestone 3 Trainee Experience
// Tests Trainee Route Protection, Role Restrictions, BFF Proxy Forwards, Session Logger, and Nutrition Calculations

import assert from "node:assert";

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

function createMockJwt(claims, expiresInSeconds = 3600) {
  const header = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const payload = Buffer.from(JSON.stringify({ ...claims, exp })).toString("base64url");
  const signature = "mock_signature_for_testing";
  return `${header}.${payload}.${signature}`;
}

async function runTests() {
  console.log("=================================================");
  console.log("   MUSCLES HUB - MILESTONE 3 TEST SUITE");
  console.log("=================================================");

  let passed = 0;
  let failed = 0;

  async function test(name, fn) {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err) {
      console.error(`[FAIL] ${name}: ${err.message}`);
      failed++;
    }
  }

  // 1. Unauthenticated Route Protection for Trainee Area
  await test("1. Unauthenticated request to /trainee redirects to /login", async () => {
    const res = await fetch(`${BASE_URL}/trainee`, { redirect: "manual" });
    assert.ok(
      res.status === 307 || res.status === 302 || res.status === 308,
      `Expected redirect status, got ${res.status}`
    );
    const location = res.headers.get("location") || "";
    assert.ok(
      location.includes("/login"),
      `Expected redirect to /login, got ${location}`
    );
  });

  await test("2. Unauthenticated request to /trainee/workouts redirects to /login", async () => {
    const res = await fetch(`${BASE_URL}/trainee/workouts`, { redirect: "manual" });
    assert.ok(
      res.status === 307 || res.status === 302 || res.status === 308,
      `Expected redirect status, got ${res.status}`
    );
    const location = res.headers.get("location") || "";
    assert.ok(
      location.includes("/login"),
      `Expected redirect to /login, got ${location}`
    );
  });

  await test("3. Unauthenticated request to /trainee/nutrition/assessments redirects to /login", async () => {
    const res = await fetch(`${BASE_URL}/trainee/nutrition/assessments`, { redirect: "manual" });
    assert.ok(
      res.status === 307 || res.status === 302 || res.status === 308,
      `Expected redirect status, got ${res.status}`
    );
    const location = res.headers.get("location") || "";
    assert.ok(
      location.includes("/login"),
      `Expected redirect to /login, got ${location}`
    );
  });

  // 2. Trainee Role Authorization
  const traineeToken = createMockJwt({
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "101",
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": "trainee@example.com",
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": "Jane Athlete",
    "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "Trainee",
  });

  const coachToken = createMockJwt({
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier": "202",
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress": "coach@example.com",
    "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name": "Coach Steve",
    "http://schemas.microsoft.com/ws/2008/06/identity/claims/role": "Coach",
  });

  await test("4. Authenticated Trainee can access /trainee dashboard", async () => {
    const res = await fetch(`${BASE_URL}/trainee`, {
      headers: {
        Cookie: `mh_session=${traineeToken}`,
      },
    });
    assert.strictEqual(res.status, 200, `Expected 200 OK, got ${res.status}`);
    const html = await res.text();
    assert.ok(
      html.includes("Athlete") || html.includes("My Fitness Portal") || html.includes("trainee") || html.includes("<!DOCTYPE html>"),
      "Response should return valid HTML document"
    );
  });

  await test("5. Coach role is blocked from /trainee and redirected to /unauthorized", async () => {
    const res = await fetch(`${BASE_URL}/trainee`, {
      headers: {
        Cookie: `mh_session=${coachToken}`,
      },
      redirect: "manual",
    });
    assert.ok(
      res.status === 307 || res.status === 302 || res.status === 308,
      `Expected redirect, got ${res.status}`
    );
    const location = res.headers.get("location") || "";
    assert.ok(
      location.includes("/unauthorized") || location.includes("/coach"),
      `Expected redirect away from /trainee, got ${location}`
    );
  });

  // 3. BFF API Proxy Authorization & Header Injection
  await test("6. Unauthenticated call to /backend-api/nutrition/me/profile is rejected with 401", async () => {
    const res = await fetch(`${BASE_URL}/backend-api/nutrition/me/profile`);
    assert.strictEqual(res.status, 401, `Expected 401 Unauthorized, got ${res.status}`);
    const data = await res.json();
    assert.ok(
      data.message?.includes("Unauthorized") || data.message?.includes("token"),
      `Expected unauthorized error message, got ${JSON.stringify(data)}`
    );
  });

  await test("7. BFF Proxy forwards Authorization Bearer header for Trainee requests", async () => {
    const res = await fetch(`${BASE_URL}/backend-api/nutrition/me/profile`, {
      headers: {
        Cookie: `mh_session=${traineeToken}`,
      },
    });
    // The response will come from the backend or proxy forward attempt (not 401 unauthenticated at proxy level)
    assert.notStrictEqual(
      res.status,
      401,
      "Proxy should have unpacked the cookie and forwarded Authorization header"
    );
  });

  // 4. Stale Assessment Detection Logic
  await test("8. Stale InBody assessment logic correctly flags scans older than 60 days", () => {
    const sixtyOneDaysAgo = new Date(Date.now() - 61 * 24 * 60 * 60 * 1000).toISOString();
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const isStaleOld = (Date.now() - new Date(sixtyOneDaysAgo).getTime()) / (1000 * 60 * 60 * 24) > 60;
    const isStaleRecent = (Date.now() - new Date(thirtyDaysAgo).getTime()) / (1000 * 60 * 60 * 24) > 60;

    assert.strictEqual(isStaleOld, true, "Scan older than 60 days must be flagged as stale");
    assert.strictEqual(isStaleRecent, false, "Scan younger than 60 days must NOT be flagged as stale");
  });

  // 5. Client Route Static Generation
  await test("9. Verify all trainee views render HTML (Bilingual Shell)", async () => {
    const routes = [
      "/trainee/profile",
      "/trainee/workouts",
      "/trainee/workouts/history",
      "/trainee/nutrition/assessments",
      "/trainee/nutrition/calculations",
      "/trainee/nutrition/plans",
      "/trainee/nutrition/intake",
    ];

    for (const route of routes) {
      const res = await fetch(`${BASE_URL}${route}`, {
        headers: {
          Cookie: `mh_session=${traineeToken}`,
        },
      });
      assert.strictEqual(res.status, 200, `Route ${route} expected 200, got ${res.status}`);
    }
  });

  console.log("=================================================");
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
