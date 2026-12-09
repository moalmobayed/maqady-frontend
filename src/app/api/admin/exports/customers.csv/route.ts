import { exportAdminCustomersCsv } from "@/lib/admin/customers/service";

export async function GET() {
  const result = await exportAdminCustomersCsv();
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
