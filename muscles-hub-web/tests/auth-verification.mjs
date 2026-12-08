// Automated Verification Test Suite for Milestone 2 Authentication
// Tests CSRF, Role-Aware Routing, HttpOnly Cookies, Token Expiration, and Route Handlers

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
  console.log("   MUSCLES HUB - MILESTONE 2 TEST SUITE");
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

  // 1. CSRF Protection
  await test("1. CSRF rejection on state-changing request with mismatched Origin", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://malicious-attacker.com",
      },
      body: JSON.stringify({ email: "test@example.com", password: "password123" }),
    });
    assert.strictEqual(res.status, 403, `Expected 403 Forbidden, got ${res.status}`);
    const data = await res.json();
    assert.ok(data.message.includes("Origin mismatch"), `Expected CSRF message, got ${data.message}`);
  });

  // 2. Rejection of unauthorized role selection in registration
  await test("2. Rejection of unauthorized role selection (Admin/Coach) during registration", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
      },
      body: JSON.stringify({
        email: "hacker@example.com",
        password: "password123",
        fullName: "Hacker",
        role: "Admin",
      }),
    });
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request, got ${res.status}`);
    const data = await res.json();
    assert.ok(
      data.message.includes("Public registration creates Trainee accounts only"),
      `Expected Trainee only error, got: ${data.message}`
    );
  });

  // 3. Validation: Missing Credentials
  await test("3. Rejection of missing credentials on login", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: BASE_URL,
      },
      body: JSON.stringify({ email: "", password: "" }),
    });
    assert.strictEqual(res.status, 400, `Expected 400 Bad Request, got ${res.status}`);
  });

  // 4. Unauthenticated session check
  await test("4. Session endpoint returns 401 when no session cookie is present", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/session`, {
      headers: { Accept: "application/json" },
    });
    assert.strictEqual(res.status, 401, `Expected 401 Unauthorized, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.authenticated, false);
    assert.strictEqual(data.user, null);
  });

  // 5. Expired token handling
  await test("5. Expired token handling returns 401 and clears expired cookie", async () => {
    // Generate token that expired 10 minutes ago
    const expiredToken = createMockJwt(
      {
        sub: "1",
        email: "trainee@muscleshub.com",
        name: "Test Trainee",
        role: "Trainee",
      },
      -600
    );

    const res = await fetch(`${BASE_URL}/api/auth/session`, {
      headers: {
        Cookie: `mh_session=${expiredToken}`,
        Accept: "application/json",
      },
    });

    assert.strictEqual(res.status, 401, `Expected 401 for expired token, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.authenticated, false);
    assert.strictEqual(data.reason, "expired");

    // Verify Set-Cookie clears the cookie
    const setCookie = res.headers.get("set-cookie") || "";
    assert.ok(
      setCookie.includes("mh_session=") && (setCookie.includes("Max-Age=0") || setCookie.includes("expires=")),
      `Expected cookie clear header, got: ${setCookie}`
    );
  });

  // 6. Valid session token reading
  await test("6. Valid session token returns decoded user metadata without exposing token", async () => {
    const validToken = createMockJwt({
      sub: "42",
      email: "athlete@muscleshub.com",
      name: "Sam Athlete",
      role: "Trainee",
    });

    const res = await fetch(`${BASE_URL}/api/auth/session`, {
      headers: {
        Cookie: `mh_session=${validToken}`,
        Accept: "application/json",
      },
    });

    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.authenticated, true);
    assert.strictEqual(data.user.id, 42);
    assert.strictEqual(data.user.email, "athlete@muscleshub.com");
    assert.strictEqual(data.user.role, "Trainee");
    assert.strictEqual(data.token, undefined, "JWT token must NOT be exposed in JSON payload");
  });

  // 7. Logout clears session cookie
  await test("7. Logout endpoint clears the session cookie with HttpOnly", async () => {
    const res = await fetch(`${BASE_URL}/api/auth/logout`, {
      method: "POST",
      headers: {
        Origin: BASE_URL,
        Accept: "application/json",
      },
    });

    assert.strictEqual(res.status, 200, `Expected 200, got ${res.status}`);
    const data = await res.json();
    assert.strictEqual(data.success, true);

    const setCookie = res.headers.get("set-cookie") || "";
    assert.ok(setCookie.includes("mh_session="), "Expected mh_session cookie in Set-Cookie");
    assert.ok(setCookie.includes("Max-Age=0") || setCookie.includes("expires="), "Expected Max-Age=0 in Set-Cookie");
    assert.ok(setCookie.toLowerCase().includes("httponly"), "Expected HttpOnly attribute on cleared cookie");
  });

  // 8. Protected route redirect when unauthenticated
  await test("8. Protected route redirect (/admin) when unauthenticated", async () => {
    const res = await fetch(`${BASE_URL}/admin`, {
      redirect: "manual",
    });

    assert.ok(
      [307, 308, 302, 303].includes(res.status),
      `Expected redirect status, got ${res.status}`
    );
    const location = res.headers.get("location") || "";
    assert.ok(location.includes("/login"), `Expected redirect to /login, got: ${location}`);
    assert.ok(location.includes("returnUrl=%2Fadmin"), `Expected returnUrl in query, got: ${location}`);
  });

  // 9. Role-aware forbidden redirect: Trainee accessing /admin -> /unauthorized
  await test("9. Role-aware forbidden protection: Trainee accessing /admin redirects to /unauthorized", async () => {
    const traineeToken = createMockJwt({
      sub: "10",
      email: "trainee@gym.com",
      name: "Trainee User",
      role: "Trainee",
    });

    const res = await fetch(`${BASE_URL}/admin`, {
      headers: {
        Cookie: `mh_session=${traineeToken}`,
      },
      redirect: "manual",
    });

    assert.ok([307, 308, 302, 303].includes(res.status), `Expected redirect, got ${res.status}`);
    const location = res.headers.get("location") || "";
    assert.ok(location.includes("/unauthorized"), `Expected redirect to /unauthorized, got: ${location}`);
  });

  // 10. Role-aware redirect: Logged in Trainee accessing /login -> redirects to /trainee
  await test("10. Authenticated user accessing /login redirects to their role dashboard", async () => {
    const coachToken = createMockJwt({
      sub: "5",
      email: "coach@gym.com",
      name: "Coach Dave",
      role: "Coach",
    });

    const res = await fetch(`${BASE_URL}/login`, {
      headers: {
        Cookie: `mh_session=${coachToken}`,
      },
      redirect: "manual",
    });

    assert.ok([307, 308, 302, 303].includes(res.status), `Expected redirect, got ${res.status}`);
    const location = res.headers.get("location") || "";
    assert.ok(location.includes("/coach"), `Expected redirect to /coach for Coach role, got: ${location}`);
  });

  // 11. Role-aware access: Admin accessing /admin -> 200 OK
  await test("11. Authorized role access: Admin accessing /admin allows entry", async () => {
    const adminToken = createMockJwt({
      sub: "1",
      email: "admin@gym.com",
      name: "Admin Boss",
      role: "Admin",
    });

    const res = await fetch(`${BASE_URL}/admin`, {
      headers: {
        Cookie: `mh_session=${adminToken}`,
      },
      redirect: "manual",
    });

    assert.strictEqual(res.status, 200, `Expected 200 OK for Admin accessing /admin, got ${res.status}`);
  });

  // 12. CSRF on Proxy route: Mismatched origin rejected on /backend-api/*
  await test("12. CSRF protection on state-changing proxy routes (/backend-api/...) returns 403", async () => {
    const res = await fetch(`${BASE_URL}/backend-api/nutrition/trainees/profile`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Origin: "https://evil-site.com",
      },
      body: JSON.stringify({}),
    });

    assert.strictEqual(res.status, 403, `Expected 403 Forbidden on CSRF mismatch, got ${res.status}`);
  });

  console.log("=================================================");
  console.log(`TOTAL TESTS: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
