import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminPersonEditor } from "@/components/admin/people/admin-person-editor";
import {
  getAdminPersonById,
  getAdminPersonBySlug,
} from "@/lib/admin/people/service";

export const metadata: Metadata = {
  title: "Edit person | Maqady Admin",
};

export default async function AdminPersonPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!slug.trim() || slug.length > 200) notFound();

  if (/^\d+$/.test(slug)) {
    const legacyResult = await getAdminPersonById(Number(slug));
    if (!legacyResult.ok) {
      return (
        <div
          role="alert"
          className="mx-auto w-full max-w-[1000px] border border-red-400/20 bg-red-500/[0.06] p-5 text-sm text-red-100"
        >
          {legacyResult.message}
        </div>
      );
    }
    redirect(`/admin/people/${encodeURIComponent(legacyResult.data.slug)}`);
  }

  const result = await getAdminPersonBySlug(slug);
  if (!result.ok) {
    return (
      <div
        role="alert"
        className="mx-auto w-full max-w-[1000px] border border-red-400/20 bg-red-500/[0.06] p-5 text-sm text-red-100"
      >
        {result.message}
      </div>
    );
  }

  return <AdminPersonEditor key={result.data.id} person={result.data} />;
}
