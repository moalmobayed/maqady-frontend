"use client";

import {
  Activity,
  Building2,
  CalendarDays,
  CreditCard,
  ExternalLink,
  Film,
  LayoutDashboard,
  Mail,
  ScanLine,
  Ticket,
  UserCog,
  Users,
  X,
  type LucideIcon,
} from "@/components/ui/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SignOutButton } from "@/components/profile/sign-out-button";

type AdminNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  badge?: string;
};

const navigationGroups: { label: string; items: AdminNavItem[] }[] = [
  {
    label: "Insights",
    items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Catalog",
    items: [
      { href: "/admin/movies", label: "Movies", icon: Film },
      { href: "/admin/people", label: "People", icon: Users },
    ],
  },
  {
    label: "Venues",
    items: [{ href: "/admin/theaters", label: "Theaters & halls", icon: Building2 }],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/showtimes", label: "Showtimes", icon: CalendarDays },
      { href: "/admin/bookings", label: "Bookings", icon: Ticket, badge: "1" },
      { href: "/admin/payments", label: "Payments", icon: CreditCard },
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/scan-tickets", label: "Scan tickets", icon: ScanLine },
    ],
  },
  {
    label: "Team & logs",
    items: [
      { href: "/admin/staff", label: "Staff", icon: UserCog, badge: "1" },
      { href: "/admin/activity-log", label: "Activity log", icon: Activity },
      { href: "/admin/message-log", label: "Message log", icon: Mail },
    ],
  },
];

type AdminSidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

export function AdminSidebar({ isOpen, onClose }: AdminSidebarProps) {
  const pathname = usePathname();

  function openSite() {
    onClose();
    window.location.assign(new URL("/", window.location.href).href);
  }

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Close admin navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/70 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-white/[0.08] bg-[#0b0a09] transition-transform duration-200 lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-white/[0.08] px-5">
          <Link
            href="/admin"
            className="inline-flex items-baseline gap-2"
            onClick={onClose}
          >
            <span className="font-admin-display text-xl font-semibold tracking-[0.14em] text-stone-100">
              MAQADY
            </span>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-orange-400">
              Admin
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="rounded-sm p-2 text-stone-300 hover:bg-white/5 hover:text-white lg:hidden"
            aria-label="Close navigation"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <nav
          aria-label="Admin navigation"
          className="flex-1 space-y-6 overflow-y-auto px-3 py-5"
        >
          {navigationGroups.map((group) => (
            <section key={group.label} aria-label={group.label}>
              <h2 className="mb-2 px-2 text-xs font-medium uppercase tracking-[0.2em] text-stone-400">
                {group.label}
              </h2>
              <ul className="space-y-1">
                {group.items.map(({ href, label, icon: Icon, badge }) => {
                  const isActive =
                    href === "/admin"
                      ? pathname === href
                      : pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={onClose}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-9 items-center gap-3 border-l-2 px-2.5 text-[15px] transition ${
                          isActive
                            ? "border-orange-500 bg-orange-500/[0.12] text-stone-100"
                            : "border-transparent text-stone-300 hover:bg-white/[0.04] hover:text-stone-100"
                        }`}
                      >
                        <Icon
                          aria-hidden="true"
                          className={`size-4 shrink-0 ${
                            isActive ? "text-orange-300" : "text-stone-400"
                          }`}
                          strokeWidth={1.8}
                        />
                        <span className="min-w-0 flex-1 truncate">{label}</span>
                        {badge && (
                          <span className="inline-flex min-w-4 items-center justify-center bg-orange-500 px-1 text-xs font-semibold leading-4 text-black">
                            {badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
          <div className="border-t border-white/[0.08] px-1 pt-4">
            <div className="flex items-center gap-3">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-white/25 bg-[#191715] text-xs font-semibold text-stone-200">
                AD
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-stone-100">
                  Staff account
                </p>
                <p className="mt-0.5 truncate text-xs text-stone-400">
                  Administrator
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={openSite}
                className="flex min-h-9 items-center justify-center gap-1.5 border border-white/[0.14] bg-[#100e0d] px-2 text-xs text-stone-200 transition hover:border-white/30 hover:bg-white/[0.04] hover:text-white"
              >
                <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
                Site
              </button>
              <SignOutButton
                redirectTo="/login"
                className="flex min-h-9 items-center justify-center gap-1.5 border border-white/[0.14] bg-[#100e0d] px-2 text-xs text-stone-200 transition hover:border-white/30 hover:bg-white/[0.04] hover:text-white disabled:cursor-wait disabled:opacity-60 [&>span]:gap-1.5 [&_svg]:size-3.5"
              />
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
}
