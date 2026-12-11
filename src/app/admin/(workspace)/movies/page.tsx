import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminMoviesList } from "@/components/admin/movies/admin-movies-list";
import { AdminMoviesListSkeleton } from "@/components/admin/movies/admin-movies-list-skeleton";

export const metadata: Metadata = {
  title: "Movies | Maqady Admin",
  description: "Manage the Maqady Cinema movie catalog.",
};

export default async function AdminMoviesPage() {
  return (
    <Suspense fallback={<AdminMoviesListSkeleton />}>
      <AdminMoviesList />
    </Suspense>
  );
}
