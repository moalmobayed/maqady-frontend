import { getAdminPaymentsSummary } from "@/lib/admin/payments/service";

export async function GET() {
  const result = await getAdminPaymentsSummary();
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }

  return Response.json(result.data, {
    headers: { "cache-control": "no-store" },
  });
}
