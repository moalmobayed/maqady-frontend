"use client";

import Link from "next/link";
import { SignInLink } from "@/components/auth/sign-in-link";
import { useAuthSessionQuery } from "@/lib/auth/queries";

type FooterAccountLinksProps = {
  linkClass: string;
};

/** The footer's Account column: account links when signed in, Sign in otherwise. */
export function FooterAccountLinks({ linkClass }: FooterAccountLinksProps) {
  const session = useAuthSessionQuery().data;

  if (session?.authenticated && session.kind === "staff") {
    return (
      <li>
        <Link href="/admin" className={linkClass}>
          Dashboard
        </Link>
      </li>
    );
  }

  if (session?.authenticated) {
    return (
      <>
        <li>
          <Link href="/my-bookings" className={linkClass}>
            My bookings
          </Link>
        </li>
        <li>
          <Link href="/profile" className={linkClass}>
            Profile
          </Link>
        </li>
      </>
    );
  }

  return (
    <li>
      <SignInLink className={linkClass} />
    </li>
  );
}
