import { notFound } from "next/navigation";

const sectionTitles: Record<string, string> = {
  movies: "Movies",
  people: "People",
  theaters: "Theaters & halls",
  showtimes: "Showtimes",
  bookings: "Bookings",
  payments: "Payments",
  customers: "Customers",
  "scan-tickets": "Scan tickets",
  staff: "Staff",
  "activity-log": "Activity log",
  "message-log": "Message log",
};

export default async function AdminSectionPlaceholder({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const title = sectionTitles[section];
  if (!title) notFound();

  return (
    <section className="mx-auto flex min-h-[50vh] max-w-3xl flex-col justify-center border border-white/[0.08] bg-[#151311] p-8 sm:p-12">
      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-orange-400">
        Admin workspace
      </p>
      <h1 className="font-cinema-display mt-3 text-4xl font-bold uppercase tracking-wide text-stone-100 sm:text-5xl">
        {title}
      </h1>
      <p className="mt-4 max-w-xl text-sm leading-6 text-stone-400">
        This section is part of the admin workspace and will be connected when
        its data and management API are ready.
      </p>
    </section>
  );
}
