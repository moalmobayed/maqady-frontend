import type { ReactNode } from "react";

type AdminPanelProps = {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
};

export function AdminPanel({
  title,
  aside,
  children,
  className = "",
}: AdminPanelProps) {
  return (
    <section
      className={`min-w-0 border border-white/[0.07] bg-[#151311] ${className}`}
    >
      <header className="flex min-h-11 items-center justify-between gap-3 border-b border-white/[0.06] px-4 sm:px-5">
        <h2 className="font-admin-display text-[21px] font-semibold uppercase tracking-wide text-stone-100">
          {title}
        </h2>
        {aside}
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}
