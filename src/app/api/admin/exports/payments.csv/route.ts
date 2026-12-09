import { exportAdminPaymentsCsv } from "@/lib/admin/payments/service";

export async function GET() {
  const result = await exportAdminPaymentsCsv();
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
      "content-disposition": 'attachment; filename="maqady-payments.csv"',
      "content-type": result.contentType,
      "x-content-type-options": "nosniff",
    },
  });
}
