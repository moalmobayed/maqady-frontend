"use client";

import { useState } from "react";
import { Mail } from "@/components/ui/icons";
import { useAuthSessionQuery } from "@/lib/auth/queries";
import { http, toApiError } from "@/lib/http/client";
import { formatWait, retryAfterOf, useCooldown } from "./auth-shell";

/** "Resend verification email" (`POST /auth/email-verification-requests`), with its rate limit. */
export function useResendVerification() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [cooldown, startCooldown] = useCooldown();

  async function send() {
    if (busy || cooldown > 0) return;
    setBusy(true);
    setMessage("");
    try {
      await http.post("/api/auth/email-verification-requests");
      setSent(true);
      setMessage("We’ve sent a new link. It works for 24 hours, and earlier links stop working.");
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === "RATE_LIMITED") {
        const wait = retryAfterOf(apiError.details);
        startCooldown(wait);
        setMessage(`You’ve asked for several links already. You can send another in ${formatWait(wait)}.`);
      } else if (apiError.status === 401) {
        setMessage("Your session has expired. Sign in again to send a new link.");
      } else {
        setMessage(apiError.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return { send, busy, sent, message, cooldown };
}

/**
 * The slim banner an unverified customer sees on their account pages: check the inbox (and spam),
 * or send the link again. Verification blocks nothing, so it informs rather than stops.
 */
export function EmailVerificationNotice({ email }: { email: string }) {
  const resend = useResendVerification();
  const label = resend.busy
    ? "Sending..."
    : resend.cooldown > 0
      ? `Resend in ${formatWait(resend.cooldown)}`
      : resend.sent
        ? "Send again"
        : "Resend verification email";

  return (
    <section
      aria-labelledby="verify-notice-heading"
      className="flex flex-col gap-4 border border-[#F2B33D]/40 bg-[#F2B33D]/[0.05] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex min-w-0 items-start gap-3.5">
        <Mail aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-[#F2B33D]" />
        <div className="min-w-0">
          <h2 id="verify-notice-heading" className="font-mono text-xs uppercase tracking-[0.16em] text-[#F5C76B]">
            Verify your email
          </h2>
          <p className="mt-1.5 text-sm leading-6 text-white/75">
            We sent a verification link to <span className="break-all font-semibold text-white">{email}</span>. Check
            your inbox, and your spam or junk folder if it isn’t there.
          </p>
          <p role="status" aria-live="polite" className="text-sm leading-6 text-white/60 empty:hidden">
            {resend.message}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => void resend.send()}
        disabled={resend.busy || resend.cooldown > 0}
        aria-busy={resend.busy || undefined}
        className="inline-flex min-h-11 shrink-0 items-center justify-center border border-white/25 px-4 text-sm font-semibold text-white transition hover:border-primary hover:bg-primary/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
      >
        {label}
      </button>
    </section>
  );
}

/** The notice for pages that don't load the profile themselves: reads the session instead. */
export function SessionEmailVerificationNotice() {
  const session = useAuthSessionQuery();
  const data = session.data;
  if (!data?.authenticated || data.kind !== "customer" || data.emailVerified !== false || !data.email) return null;
  return <EmailVerificationNotice email={data.email} />;
}
