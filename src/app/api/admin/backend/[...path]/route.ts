import { cookies } from "next/headers";
import { ACCESS_TOKEN_COOKIE } from "@/lib/auth/session-tokens";
import { backendRequest, BackendUnreachableError, type BackendResponse } from "@/lib/http/server";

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
type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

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

  const headers: Record<string, string> = {};
  const idempotencyKey = request.headers.get("idempotency-key");
  if (idempotencyKey) headers["idempotency-key"] = idempotencyKey;

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "DELETE") {
    body = await request.text();
    if (body) headers["content-type"] = "application/json";
  }

  let response: BackendResponse<ArrayBuffer | null>;
  try {
    response = await backendRequest<ArrayBuffer | null>(target, {
      method: request.method as Method,
      accessToken,
      params: new URL(request.url).searchParams,
      data: body || undefined,
      headers,
      responseType: "arraybuffer",
      timeoutMs: path[0] === "exports" ? EXPORT_TIMEOUT_MS : REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (error instanceof BackendUnreachableError && error.reason === "not_configured") {
      return Response.json({ message: "The admin service is not configured." }, { status: 500 });
    }
    console.error("Admin API request failed:", error);
    return Response.json(
      { message: "We couldn't reach the admin service. Please try again." },
      { status: 502 },
    );
  }

  if (response.status === 204) return new Response(null, { status: 204 });
  const contentType = response.headers["content-type"];
  const passOn: Record<string, string> = {
    "content-type": typeof contentType === "string" && contentType ? contentType : "application/json",
  };
  const disposition = response.headers["content-disposition"];
  if (typeof disposition === "string" && disposition) passOn["content-disposition"] = disposition;
  return new Response(response.data, { status: response.status, headers: passOn });
}

export const GET = forward;
export const POST = forward;
export const PATCH = forward;
export const PUT = forward;
export const DELETE = forward;
