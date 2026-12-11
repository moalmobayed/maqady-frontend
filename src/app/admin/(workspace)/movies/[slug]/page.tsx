import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { AdminMovieEditor } from "@/components/admin/movies/admin-movie-editor";
import { getAdminMovieBySlug } from "@/lib/admin/movies/service";

export const metadata: Metadata = {
  title: "Movie | Maqady Admin",
};

type AdminMoviePageProps = {
  params: Promise<{ slug: string }>;
};

export default async function AdminMoviePage({
  params,
}: AdminMoviePageProps) {
  const { slug } = await params;
  const result = await getAdminMovieBySlug(slug);
  if (!result.ok && result.status === 404) notFound();

  if (!result.ok) {
    return (
      <div className="mx-auto w-full max-w-[1000px] border border-red-400/20 bg-red-500/[0.06] p-5 text-sm text-red-100">
        <p role="alert">{result.message}</p>
        <Link
          href="/admin/movies"
          className="mt-4 inline-flex min-h-9 items-center border border-red-300/30 px-3 text-xs font-medium hover:bg-red-400/10"
        >
          Return to movies
        </Link>
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="min-h-72 animate-pulse bg-white/[0.03]" />}>
      <AdminMovieEditor
        key={result.movie.publicSlug || "new"}
        initialMovie={result.movie}
      />
    </Suspense>
  );
}
