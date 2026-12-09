import {
  deleteAdminCustomer,
  getAdminCustomerById,
  updateAdminCustomer,
} from "@/lib/admin/customers/service";
import { parseAdminCustomerUpdatePayload } from "@/lib/admin/customers/payload-validation";

export async function GET(
  _request: Request,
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

  const result = await getAdminCustomerById(id);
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

export async function PATCH(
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "Provide a valid JSON customer update." },
      { status: 400 },
    );
  }

  const payload = parseAdminCustomerUpdatePayload(body);
  if (!payload) {
    return Response.json(
      { message: "Provide a valid customer name, email, phone, and status." },
      { status: 400 },
    );
  }

  const result = await updateAdminCustomer(id, payload);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }
  if (result.data.id !== id) {
    console.error("Admin customer update response returned a different customer ID.");
    return Response.json(
      { message: "The customer service returned incomplete information." },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }

  return Response.json(result.data, {
    headers: { "cache-control": "no-store" },
  });
}

export async function DELETE(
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

  const result = await deleteAdminCustomer(id, idempotencyKey);
  if (!result.ok) {
    return Response.json(
      { message: result.message },
      {
        status: result.status,
        headers: { "cache-control": "no-store" },
      },
    );
  }
  if (result.data.customerId !== id) {
    console.error("Admin customer deletion response returned a different customer ID.");
    return Response.json(
      { message: "The customer service returned incomplete deletion information." },
      { status: 502, headers: { "cache-control": "no-store" } },
    );
  }

  return Response.json(result.data, {
    headers: { "cache-control": "no-store" },
  });
}
