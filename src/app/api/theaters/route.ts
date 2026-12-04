import { getTheaters } from "@/lib/theaters/service";

export async function GET() {
  const result = await getTheaters();

  if (!result.ok) {
    return Response.json(
      { error: result.error.message },
      { status: result.error.kind === "configuration" ? 500 : 502 },
    );
  }

  return Response.json(result.data);
}
