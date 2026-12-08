// Muscles Hub Web - API Client Foundation
// Strictly designed for Next.js App Router and proxy routing.
// Prepared for HttpOnly cookie authentication in Milestone 2.

import { ApiError } from "./types";

const PROXY_PREFIX = "/backend-api";

export async function apiFetch<T = unknown>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  // Ensure endpoint starts with /
  const normalizedEndpoint = endpoint.startsWith("/") ? endpoint : `/${endpoint}`;
  
  // In the browser, route through the Next.js reverse proxy (/backend-api/...)
  const url = `${PROXY_PREFIX}${normalizedEndpoint}`;

  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  const response = await fetch(url, {
    ...options,
    headers,
    // Prepared for Milestone 2: automatic same-origin cookie transport
    credentials: "same-origin",
  });

  if (!response.ok) {
    let errorMessage = `HTTP Error ${response.status}: ${response.statusText}`;
    let details: Record<string, string[]> | undefined;

    try {
      const errorJson = await response.json();
      if (typeof errorJson === "string") {
        errorMessage = errorJson;
      } else if (errorJson?.message) {
        errorMessage = errorJson.message;
      } else if (errorJson?.title) {
        errorMessage = errorJson.title;
      }
      if (errorJson?.errors) {
        details = errorJson.errors;
      }
    } catch {
      // Body was not JSON
    }

    const apiError: ApiError = {
      status: response.status,
      message: errorMessage,
      details,
    };
    throw apiError;
  }

  // Handle 204 No Content / 205 Reset Content
  if (response.status === 204 || response.status === 205) {
    return null as unknown as T;
  }

  // Handle empty bodies safely across all responses
  const text = await response.text();
  if (!text || text.trim() === "" || text.trim() === "null") {
    return null as unknown as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}
