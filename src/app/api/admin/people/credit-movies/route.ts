import { searchAdminCreditMovies } from "@/lib/admin/people/service";

/** Movie search for the person editor's "Add credit" picker. */
export async function GET(request: Request) {
  const queries = new URL(request.url).searchParams.getAll("q");
  const query = queries.length === 1 ? queries[0].trim() : "";
  if (query.length < 2 || query.length > 100) {
    return Response.json(
      { message: "Search with 2 to 100 characters." },
      { status: 400 },
    );
  }

  const result = await searchAdminCreditMovies(query);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(
    { items: result.data },
    { headers: { "cache-control": "no-store" } },
  );
}
