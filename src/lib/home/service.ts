import "server-only";
import { cache } from "react";
import {
  isHomeData,
  type HomeDataResult,
  type HomeLoadError,
} from "./types";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";

const REQUEST_TIMEOUT_MS = 60_000;

function failure(
  kind: HomeLoadError["kind"],
  message: string,
): HomeDataResult {
  return { ok: false, error: { kind, message } };
}

async function fetchHomeData(): Promise<HomeDataResult> {
  let response: BackendResponse;
  try {
    response = await backendRequest("home", { timeoutMs: REQUEST_TIMEOUT_MS });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return failure(
        "configuration",
        "The Home data service URL is invalid. Check MAQADY_API_BASE_URL.",
      );
    }
    console.error("Home API request failed:", error);
    return failure(
      "network",
      "We couldn't reach the cinema service. It may be starting up; please try again shortly.",
    );
  }

  if (!response.ok) {
    console.error("Home API returned an unsuccessful response:", {
      status: response.status,
      requestId: response.headers["x-request-id"] ?? null,
    });
    return failure(
      "http",
      response.status === 503
        ? "The cinema service is temporarily unavailable. Please try again shortly."
        : "We couldn't load the latest cinema information. Please try again.",
    );
  }

  const payload = response.data;
  if (typeof payload === "string") {
    console.error("Home API returned invalid JSON.");
    return failure(
      "invalid-response",
      "The cinema service returned an unreadable response. Please try again.",
    );
  }

  if (!isHomeData(payload)) {
    console.error("Home API response did not match the expected contract.");
    return failure(
      "invalid-response",
      "The cinema service returned incomplete information. Please try again later.",
    );
  }

  return { ok: true, data: payload };
}

export const getHomeData = cache(fetchHomeData);
