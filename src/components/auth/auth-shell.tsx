"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Eye, EyeOff } from "@/components/ui/icons";

/** The sign-in form's input, button and feedback styles, shared by the emailed-link pages. */
export const AUTH_INPUT =
  "h-[68px] w-full border border-white/20 bg-[#14110f] px-5 text-base text-white placeholder:text-white/45 focus-visible:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary disabled:opacity-60 sm:text-lg";
export const AUTH_SUBMIT =
  "flex h-[76px] w-full items-center justify-center bg-primary px-5 text-lg font-bold text-primary-foreground transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none sm:text-xl";
export const AUTH_FEEDBACK =
  "border border-amber-200/20 bg-amber-200/[0.06] px-4 py-3 text-sm leading-6 text-amber-50/85";

const ACTION_PRIMARY =
  "inline-flex min-h-[56px] items-center justify-center bg-primary px-6 text-base font-bold text-primary-foreground transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-70";
const ACTION_SECONDARY =
  "inline-flex min-h-[56px] items-center justify-center border border-white/25 px-6 text-base font-semibold text-white transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export type AuthAction =
  | { label: string; href: string }
  | { label: string; onClick: () => void; busy?: boolean };

/**
 * The frame of the emailed-link pages (forgot and reset password, verify email, staff set
 * password): the sign-in page's width and spacing, a mono eyebrow, the condensed display heading
 * underlined in orange.
 */
export function AuthShell({
  eyebrow,
  title,
  intro,
  children,
}: {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-[1080px] flex-1 items-center px-5 py-12 pt-28 sm:px-8">
      <section aria-labelledby="auth-shell-title" className="mx-auto w-full max-w-[760px]">
        <div className="relative border-b border-white/15 pb-5">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-primary">{eyebrow}</p>
          <h1
            id="auth-shell-title"
            className="mt-3 font-cinema-display text-[clamp(40px,7vw,72px)] font-bold uppercase leading-[0.9] tracking-wide text-white"
          >
            {title}
          </h1>
          <span aria-hidden="true" className="absolute -bottom-px left-0 h-[3px] w-24 bg-primary" />
        </div>
        {intro ? <div className="mt-6 max-w-[620px] text-base leading-7 text-white/65">{intro}</div> : null}
        <div className="mt-7">{children}</div>
      </section>
    </main>
  );
}

function ActionButton({ action, primary }: { action: AuthAction; primary: boolean }) {
  const className = primary ? ACTION_PRIMARY : ACTION_SECONDARY;
  if ("href" in action) {
    return (
      <Link href={action.href} className={className}>
        {action.label}
      </Link>
    );
  }
  return (
    <button
      type="button"
      onClick={action.onClick}
      disabled={action.busy}
      aria-busy={action.busy || undefined}
      className={className}
    >
      {action.label}
    </button>
  );
}

const TONES = {
  success: { box: "border-[#3FBF7F]/45 bg-[#3FBF7F]/[0.05]", icon: "#3FBF7F" },
  brand: { box: "border-primary/45 bg-primary/[0.05]", icon: "#F2601E" },
  warn: { box: "border-[#F2B33D]/45 bg-[#F2B33D]/[0.05]", icon: "#F2B33D" },
  error: { box: "border-[#FF6B5E]/45 bg-[#FF6B5E]/[0.05]", icon: "#FF6B5E" },
} as const;

/**
 * One outcome of a link page (sent, saved, expired, invalid…). The heading takes focus when it
 * appears, so keyboard and screen-reader users land on the result.
 */
export function AuthResult({
  tone,
  icon,
  heading,
  children,
  actions = [],
  role = "status",
  code,
}: {
  tone: keyof typeof TONES;
  icon: ReactNode;
  heading: string;
  children: ReactNode;
  actions?: AuthAction[];
  role?: "status" | "alert";
  code?: string;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    headingRef.current?.focus();
  }, [heading]);

  return (
    <div role={role} className={`flex flex-col items-start gap-4 border px-5 py-7 sm:px-8 sm:py-9 ${TONES[tone].box}`}>
      {/* Inline colour, as IconBox does: the global `* { border-color }` rule outranks utilities. */}
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center border-2"
        style={{ borderColor: TONES[tone].icon, color: TONES[tone].icon }}
      >
        {icon}
      </span>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="font-cinema-display text-[clamp(30px,4vw,44px)] font-bold uppercase leading-[0.95] text-white focus:outline-none"
      >
        {heading}
      </h2>
      <div className="max-w-[560px] text-base leading-7 text-white/70">{children}</div>
      {code ? <span className="font-mono text-xs uppercase tracking-[0.14em] text-white/45">{code}</span> : null}
      {actions.length > 0 ? (
        <div className="mt-1 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
          {actions.map((action, index) => (
            <ActionButton key={action.label} action={action} primary={index === 0} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** A new-password input with the sign-in form's show/hide toggle. */
export function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  disabled,
  describedBy,
  invalid,
  autoFocus,
}: {
  id: string;
  name: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  describedBy?: string;
  invalid?: boolean;
  autoFocus?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-white">
        {label}
      </label>
      <div className="flex h-[68px] border border-white/20 bg-[#14110f] focus-within:border-primary focus-within:outline focus-within:outline-2 focus-within:outline-offset-0 focus-within:outline-primary">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete="new-password"
          required
          minLength={8}
          maxLength={128}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          disabled={disabled}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          autoFocus={autoFocus}
          className="min-w-0 flex-1 bg-transparent px-5 text-base text-white placeholder:text-white/45 focus-visible:outline-none disabled:opacity-60 sm:text-lg"
        />
        <button
          type="button"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          className="inline-flex w-[68px] shrink-0 items-center justify-center border-l border-white/15 text-white/75 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          {visible ? <EyeOff aria-hidden="true" className="size-5" /> : <Eye aria-hidden="true" className="size-5" />}
        </button>
      </div>
    </div>
  );
}

/** Seconds left of a rate limit, counting down to zero. */
export function useCooldown(): [number, (seconds: number) => void] {
  const [until, setUntil] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until === null) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= until) setUntil(null);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [until]);
  const left = until === null ? 0 : Math.max(0, Math.ceil((until - now) / 1000));
  const start = (seconds: number) => {
    const current = Date.now();
    setNow(current);
    setUntil(current + seconds * 1000);
  };
  return [left, start];
}

/** "1 min 05 s" / "45 s". */
export function formatWait(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  return rest === 0 ? `${minutes} min` : `${minutes} min ${String(rest).padStart(2, "0")} s`;
}

/** The `Retry-After` seconds a rate-limited answer carried, if any. */
export function retryAfterOf(details: Record<string, unknown> | null): number {
  const value = details?.retryAfterSeconds;
  return typeof value === "number" && value > 0 ? Math.ceil(value) : 60;
}
