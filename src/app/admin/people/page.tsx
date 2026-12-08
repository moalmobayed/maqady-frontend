import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { AdminPeopleDirectory } from "@/components/admin/people/admin-people-directory";
import { AdminPeopleSkeleton } from "@/components/admin/people/admin-people-skeleton";
import {
  getAdminPeople,
  getAdminPeopleRoleCounts,
} from "@/lib/admin/people/service";

export const metadata: Metadata = {
  title: "People | Maqady Admin",
  description: "Browse the Maqady Cinema actors and crew directory.",
};

async function AdminPeopleContent() {
  await connection();
  const result = await getAdminPeople();
  const countsResult = result.ok
    ? await getAdminPeopleRoleCounts(result.data)
    : null;

  return (
    <AdminPeopleDirectory
      key={
        result.ok
          ? result.data.items.map((person) => person.id).join(",")
          : result.message
      }
      people={result.ok ? result.data.items : []}
      total={result.ok ? result.data.total : 0}
      nextCursor={result.ok ? result.data.nextCursor : null}
      roleCounts={countsResult?.ok ? countsResult.data : null}
      roleCountsError={
        countsResult && !countsResult.ok ? countsResult.message : null
      }
      error={result.ok ? null : result.message}
    />
  );
}

export default function AdminPeoplePage() {
  return (
    <Suspense fallback={<AdminPeopleSkeleton />}>
      <AdminPeopleContent />
    </Suspense>
  );
}
