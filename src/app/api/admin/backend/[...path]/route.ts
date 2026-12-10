import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";

/**
 * Forwards the admin workspace's theater, hall and scan calls to the Maqady API with the staff
 * session's access token, which lives in an httpOnly cookie the browser cannot read.
 * Only the resources the Theaters & halls and Scan tickets pages use are reachable.
 */
const ALLOWED_ROOTS = new Set(["theaters", "halls", "overview", "scans"]);
const SEGMENT = /^[A-Za-z0-9_-]+$/;
const REQUEST_TIMEOUT_MS = 20_000;

type RouteContext = { params: Promise<{ path: string[] }> };

async function forward(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  if (path.length === 0 || !ALLOWED_ROOTS.has(path[0]) || !path.every((part) => SEGMENT.test(part))) {
    return Response.json({ message: "This admin resource is not available." }, { status: 404 });
  }

  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return Response.json(
      { message: "Your staff session has expired. Please sign in again." },
      { status: 401 },
    );
  }

  const endpoint = apiUrl(`admin/${path.join("/")}`);
  if (!endpoint) {
    return Response.json({ message: "The admin service is not configured." }, { status: 500 });
  }
  endpoint.search = new URL(request.url).search;

  const headers: Record<string, string> = {
    accept: "application/json",
    authorization: `Bearer ${accessToken}`,
  };
  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) headers["idempotency-key"] = idempotencyKey;

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "DELETE") {
    body = await request.text();
    if (body) headers["content-type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin API request failed:", error);
    return Response.json(
      { message: "We couldn't reach the admin service. Please try again." },
      { status: 502 },
    );
  }

  if (response.status === 204) return new Response(null, { status: 204 });
  const text = await response.text();
  return new Response(text, {
    status: response.status,
    headers: { "content-type": response.headers.get("content-type") ?? "application/json" },
  });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
