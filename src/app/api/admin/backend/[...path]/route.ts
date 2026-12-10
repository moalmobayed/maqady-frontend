import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE, apiUrl } from "@/lib/auth/session-tokens";

/**
 * Forwards the admin workspace's calls to the Maqady API with the staff session's access token,
 * which lives in an httpOnly cookie the browser cannot read. Only the admin resources the
 * Theaters & halls, Scan tickets and Bookings pages use are reachable, plus two public reads
 * under `public/`: a showtime's seat page and its taken seats, for the booking seat map.
 */
const ALLOWED_ROOTS = new Set([
  "theaters",
  "halls",
  "overview",
  "scans",
  "bookings",
  "counter-holds",
  "exports",
  "showtimes",
  "customers",
]);
const PUBLIC_READS = [/^showtimes\/\d+$/, /^showtimes\/\d+\/seats$/];
const SEGMENT = /^[A-Za-z0-9_-]+$/;
const REQUEST_TIMEOUT_MS = 20_000;
/** A full export can take a while on a large month. */
const EXPORT_TIMEOUT_MS = 120_000;

type RouteContext = { params: Promise<{ path: string[] }> };

async function forward(request: Request, { params }: RouteContext): Promise<Response> {
  const { path } = await params;
  const isPublic = path[0] === "public";
  const target = isPublic ? path.slice(1).join("/") : `admin/${path.join("/")}`;
  const allowed = isPublic
    ? request.method === "GET" && PUBLIC_READS.some((pattern) => pattern.test(target))
    : path.length > 0 && ALLOWED_ROOTS.has(path[0]);
  if (!allowed || !path.every((part) => SEGMENT.test(part) || /^[A-Za-z0-9_-]+\.(csv|pdf)$/.test(part))) {
    return Response.json({ message: "This admin resource is not available." }, { status: 404 });
  }

  const accessToken = (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;
  if (!accessToken) {
    return Response.json(
      { message: "Your staff session has expired. Please sign in again." },
      { status: 401 },
    );
  }

  const endpoint = apiUrl(target);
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
      signal: AbortSignal.timeout(path[0] === "exports" ? EXPORT_TIMEOUT_MS : REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    console.error("Admin API request failed:", error);
    return Response.json(
      { message: "We couldn't reach the admin service. Please try again." },
      { status: 502 },
    );
  }

  if (response.status === 204) return new Response(null, { status: 204 });
  const passOn: Record<string, string> = {
    "content-type": response.headers.get("content-type") ?? "application/json",
  };
  const disposition = response.headers.get("content-disposition");
  if (disposition) passOn["content-disposition"] = disposition;
  return new Response(await response.arrayBuffer(), { status: response.status, headers: passOn });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
