import Link from "next/link";
import { CalendarDays, UserRound } from "@/components/ui/icons";
import { SignOutButton } from "@/components/profile/sign-out-button";

type AccountSection = "profile" | "bookings";

const ITEMS = [
  { section: "profile", href: "/profile", label: "Profile", Icon: UserRound },
  { section: "bookings", href: "/my-bookings", label: "My bookings", Icon: CalendarDays },
] as const;

const BASE =
  "flex min-h-14 items-center justify-between gap-3 whitespace-nowrap border-l-2 px-3 text-sm transition";
const ACTIVE = "border-[#FF5500] bg-[#FF5500]/10 font-semibold text-white";
const IDLE = "border-transparent text-white/70 hover:border-white/15 hover:bg-white/[0.03] hover:text-white";

/** The account sidebar: Profile, My bookings and Sign out, with the current page marked. */
export function AccountNav({ active }: { active: AccountSection }) {
  return (
    <aside className="w-full lg:w-64">
      <nav aria-label="Account" className="flex flex-col gap-2">
        {ITEMS.map(({ section, href, label, Icon }) => (
          <Link
            key={section}
            href={href}
            aria-current={section === active ? "page" : undefined}
            className={`${BASE} ${section === active ? ACTIVE : IDLE}`}
          >
            <span className="flex items-center gap-3 whitespace-nowrap">
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <span>{label}</span>
            </span>
          </Link>
        ))}
        <SignOutButton />
      </nav>
    </aside>
  );
}
