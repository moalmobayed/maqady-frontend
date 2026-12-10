import { ADMIN_PAYMENT_LIST_PARAMS, getAdminPaymentsPage } from "@/lib/admin/payments/service";

export async function GET(request: Request) {
  const incoming = new URL(request.url).searchParams;
  const params = new URLSearchParams();
  for (const name of ADMIN_PAYMENT_LIST_PARAMS) {
    const values = incoming.getAll(name);
    if (values.length > 1) {
      return Response.json(
        { message: `Provide at most one ${name}.` },
        { status: 400 },
      );
    }
    if (values.length === 1 && values[0].trim()) params.set(name, values[0].trim());
  }

  const result = await getAdminPaymentsPage(params);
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
