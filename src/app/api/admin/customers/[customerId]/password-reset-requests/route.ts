import { requestAdminCustomerPasswordReset } from "@/lib/admin/customers/service";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ customerId: string }> },
) {
  const { customerId } = await params;
  if (!/^[1-9]\d*$/.test(customerId)) {
    return Response.json(
      { message: "Provide a valid customer ID." },
      { status: 400 },
    );
  }

  const id = Number(customerId);
  if (!Number.isSafeInteger(id)) {
    return Response.json(
      { message: "Provide a valid customer ID." },
      { status: 400 },
    );
  }

  const idempotencyKey = request.headers.get("Idempotency-Key")?.trim();
  if (
    !idempotencyKey ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      idempotencyKey,
    )
  ) {
    return Response.json(
      { message: "Provide a valid UUID in the Idempotency-Key header." },
      { status: 400 },
    );
  }

  const result = await requestAdminCustomerPasswordReset(id, idempotencyKey);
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
