import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { notFound, permanentRedirect } from "next/navigation";
import { TheaterDetailsPage } from "@/components/theaters/theater-details-page";
import { parseIdOrSlug, slugOrId, theaterHref } from "@/lib/slugs";
import { getTheaterDetails, getTheaterShowtimes } from "@/lib/theaters/service";

type Props = { params: Promise<{ theaterId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const idOrSlug = parseIdOrSlug((await params).theaterId);
  if (idOrSlug === null) return { title: "Theater | Maqady" };
  const result = await getTheaterDetails(idOrSlug);
  return { title: result.ok ? `${result.data.name} | Maqady` : "Theater | Maqady" };
}

export default async function TheaterDetailsRoute({ params }: Props) {
  await connection();
  const { theaterId: segment } = await params;
  const idOrSlug = parseIdOrSlug(segment);
  if (idOrSlug === null) notFound();
  const details = await getTheaterDetails(idOrSlug);
  if (!details.ok) {
    if (details.error.kind === "not-found") notFound();
    return <div className="mx-auto w-full max-w-[1200px] flex-1 px-5 pb-16 pt-32"><ErrorBoundaryState message={details.error.message} /></div>;
  }
  // An id, an old slug or another case: send the browser to the theater's current address.
  if (slugOrId(details.data) !== idOrSlug || decodeURIComponent(segment) !== idOrSlug) {
    permanentRedirect(theaterHref(details.data));
  }
  const id = details.data.id;
  const showtimes = await getTheaterShowtimes(id);
  return (
    <TheaterDetailsPage
      key={id}
      initialData={{
        theater: details.data,
        showtimes: showtimes.ok ? showtimes.data : null,
        showtimesError: showtimes.ok ? null : showtimes.error.message,
      }}
    />
  );
}

function ErrorBoundaryState({ message }: { message: string }) {
  return <section role="alert" className="border border-red-500/30 bg-[#151313] p-8 text-center"><h1 className="font-cinema-display text-3xl uppercase">Theater unavailable</h1><p className="mt-3 text-sm text-white/60">{message}</p><Link href="/theaters" className="mt-5 inline-block border border-primary px-4 py-2 text-sm text-primary">Back to theaters</Link></section>;
}
