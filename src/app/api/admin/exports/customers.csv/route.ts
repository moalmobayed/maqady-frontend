import { ADMIN_CUSTOMER_EXPORT_PARAMS, exportAdminCustomersCsv } from "@/lib/admin/customers/service";

export async function GET(request: Request) {
  const incoming = new URL(request.url).searchParams;
  const params = new URLSearchParams();
  for (const name of ADMIN_CUSTOMER_EXPORT_PARAMS) {
    const value = incoming.get(name)?.trim();
    if (value) params.set(name, value);
  }

  const result = await exportAdminCustomersCsv(params);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return new Response(result.body, {
    headers: {
      "cache-control": "no-store",
      "content-disposition": 'attachment; filename="maqady-customers.csv"',
      "content-type": result.contentType,
      "x-content-type-options": "nosniff",
    },
  });
}
