import { NextResponse } from "next/server";

export async function GET() {
  const backendUrl = process.env.BACKEND_API_URL || "https://localhost:7185";

  try {
    // Probe backend root or swagger endpoint with a short timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 4000);

    const res = await fetch(`${backendUrl}/swagger/v1/swagger.json`, {
      signal: controller.signal,
      cache: "no-store",
    });

    clearTimeout(timeoutId);

    return NextResponse.json({
      ok: res.ok,
      status: res.status,
      backendUrl,
      timestamp: new Date().toISOString(),
      message: res.ok
        ? "Connected to .NET 10 Web API successfully"
        : `Backend responded with HTTP ${res.status}`,
    });
  } catch (error: unknown) {
    const errMessage = error instanceof Error ? error.message : "Unknown connection failure";
    return NextResponse.json(
      {
        ok: false,
        status: 503,
        backendUrl,
        timestamp: new Date().toISOString(),
        message: `Failed to reach backend at ${backendUrl}: ${errMessage}`,
      },
      { status: 503 }
    );
  }
}
