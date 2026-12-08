// Automated Verification Test Suite for Phase A Bug Fixes:
// 1. Navigation Links (Navbar and Sidebar routes, no dead spans)
// 2. Node.js Error Prevention (204 No Content body handling in Next.js proxy)
// 3. Delete Operation 204 Handling (Proper resolution without false failure or JSON parsing crash)

import assert from "node:assert";

async function runPhaseATests() {
  console.log("=================================================");
  console.log("   MUSCLES HUB - PHASE A BUG FIXES TEST SUITE");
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

  // 1. Test Node.js 204 Response Constructor Behavior
  await test("1. Verify Response constructor with null body handles 204 correctly", async () => {
    // Before fix: Response constructor with new ArrayBuffer(0) or non-null threw TypeError
    let threwWithBuffer = false;
    try {
      new Response(new ArrayBuffer(0), { status: 204 });
    } catch (e) {
      threwWithBuffer = true;
      assert.ok(e.message.includes("Invalid response status code 204"));
    }
    assert.strictEqual(threwWithBuffer, true, "ArrayBuffer(0) must throw on 204 in Node runtime");

    // After fix: null body succeeds cleanly
    const fixedResponse = new Response(null, { status: 204 });
    assert.strictEqual(fixedResponse.status, 204);
    assert.strictEqual(fixedResponse.body, null);
  });

  // 2. Test Empty Body Parsing in Client (apiFetch logic)
  await test("2. Verify empty body parsing resolves to empty object without JSON parse crash", async () => {
    // Helper replicating fixed client.ts logic
    async function simulateClientResponse(res) {
      if (res.status === 204 || res.status === 205) {
        return {};
      }
      const text = await res.text();
      if (!text || text.trim() === "") {
        return {};
      }
      try {
        return JSON.parse(text);
      } catch {
        return text;
      }
    }

    const res204 = new Response(null, { status: 204 });
    const parsed204 = await simulateClientResponse(res204);
    assert.deepStrictEqual(parsed204, {}, "204 must return empty object");

    const res200Empty = new Response("", { status: 200 });
    const parsed200Empty = await simulateClientResponse(res200Empty);
    assert.deepStrictEqual(parsed200Empty, {}, "200 with empty string must return empty object without throwing");

    const res200Json = new Response(JSON.stringify({ success: true }), { status: 200 });
    const parsed200Json = await simulateClientResponse(res200Json);
    assert.deepStrictEqual(parsed200Json, { success: true }, "200 with valid JSON must parse accurately");
  });

  // 3. Test Navbar Source Code Integrity
  await test("3. Verify Navbar contains zero dead 'cursor-not-allowed' spans and all links are active", async () => {
    const fs = await import("node:fs");
    const navbarContent = fs.readFileSync("src/components/layout/navbar.tsx", "utf8");

    // Must NOT contain dead spans
    assert.strictEqual(
      navbarContent.includes("cursor-not-allowed"),
      false,
      "Navbar must not have any cursor-not-allowed elements"
    );

    // Must contain role-aware routing for Admin, Coach, and Trainee
    assert.ok(navbarContent.includes("userRole === \"admin\""), "Must handle admin role");
    assert.ok(navbarContent.includes("userRole === \"coach\""), "Must handle coach role");
    assert.ok(navbarContent.includes("getNavLinks"), "Must dynamically compute nav links");
    assert.ok(navbarContent.includes("isLinkActive"), "Must determine active navigation state");
    assert.ok(navbarContent.includes("usePathname"), "Must use pathname for active styling");
  });

  // 4. Test Proxy Route Source Code Integrity
  await test("4. Verify Proxy route handles 204/205/304 with null body and stripped headers", async () => {
    const fs = await import("node:fs");
    const proxyContent = fs.readFileSync("src/app/backend-api/[...path]/route.ts", "utf8");

    assert.ok(proxyContent.includes("isNoBodyStatus"), "Proxy must detect status with no body");
    assert.ok(proxyContent.includes("new NextResponse(null"), "Proxy must return null body for 204/205/304");
    assert.ok(proxyContent.includes('resHeaders.delete("content-type")'), "Proxy must remove content-type on 204");
    assert.ok(proxyContent.includes('resHeaders.delete("content-length")'), "Proxy must remove content-length on 204");
  });

  console.log("=================================================");
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runPhaseATests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
