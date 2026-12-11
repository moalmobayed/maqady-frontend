import { callBookingApi, customerAccessToken, passThrough } from "@/lib/booking/server";

const TABS = new Set(["upcoming", "past"]);

function invalid(message: string): Response {
  return Response.json(
    { error: { code: "VALIDATION_FAILED", message } },
    { status: 400, headers: { "cache-control": "no-store" } },
  );
}

/** The signed-in customer's bookings, one page of one tab, fetched with the session token. */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const tab = query.get("tab") ?? "upcoming";
  const cursor = query.get("cursor");
  const limit = query.get("limit");

  if (!TABS.has(tab)) return invalid("Choose the upcoming or past tab.");
  if (cursor !== null && (cursor.length === 0 || cursor.length > 512)) return invalid("This page link is not valid.");
  if (limit !== null && !/^(?:[1-9]\d?|100)$/.test(limit)) return invalid("Ask for 1 to 100 bookings per page.");

  const accessToken = await customerAccessToken();
  if (!accessToken) {
    return Response.json(
      { error: { code: "UNAUTHENTICATED", message: "Your session has expired. Please sign in again." } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const params = new URLSearchParams({ tab });
  if (cursor) params.set("cursor", cursor);
  if (limit) params.set("limit", limit);
  const result = await callBookingApi(`me/bookings?${params.toString()}`, { accessToken });
  return result.ok ? passThrough(result.response) : result.response;
}
