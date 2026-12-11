"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { isPublicAdminPage } from "@/lib/auth/public-admin-pages";

export function CustomerFooterVisibility({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !isPublicAdminPage(pathname)) {
    return null;
  }

  return children;
}
