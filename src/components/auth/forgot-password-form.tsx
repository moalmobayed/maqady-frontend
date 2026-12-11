"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Mail } from "@/components/ui/icons";
import { ApiError, http, toApiError } from "@/lib/http/client";
import {
  AUTH_FEEDBACK,
  AUTH_INPUT,
  AUTH_SUBMIT,
  AuthResult,
  AuthShell,
  formatWait,
  retryAfterOf,
  useCooldown,
} from "./auth-shell";

/**
 * Forgot password, for customers and staff alike (the sign-in form is shared). The result is the
 * same whether or not the email has an account, so the page never says which emails exist.
 */
export function ForgotPasswordForm({ initialEmail }: { initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [cooldown, startCooldown] = useCooldown();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = email.trim();
    if (!value) {
      setFeedback("Enter the email you use to sign in.");
      return;
    }
    setSubmitting(true);
    setFeedback("");
    try {
      await http.post("/api/auth/password-reset-requests", { email: value });
      setSentTo(value);
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError instanceof ApiError && apiError.code === "RATE_LIMITED") {
        const wait = retryAfterOf(apiError.details);
        startCooldown(wait);
        setFeedback(`Too many reset requests for this email. Try again in ${formatWait(wait)}.`);
      } else {
        setFeedback(apiError.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  if (sentTo) {
    return (
      <AuthShell eyebrow="Account · Password" title="Check your email">
        <AuthResult
          tone="brand"
          icon={<Mail aria-hidden="true" className="size-7" />}
          heading="Link on its way"
          actions={[
            { label: "Back to sign in", href: "/login" },
            {
              label: "Use another email",
              onClick: () => {
                setSentTo(null);
                setFeedback("");
              },
            },
          ]}
        >
          <p>
            If an account exists for <span className="break-all font-semibold text-white">{sentTo}</span>, we’ve
            emailed a link to set a new password. It works once, for 1 hour.
          </p>
          <p className="mt-3 text-sm leading-6 text-white/55">
            Nothing after a few minutes? Check your spam or junk folder, and make sure the address is the one you
            signed up with.
          </p>
        </AuthResult>
      </AuthShell>
    );
  }

  const busy = submitting || cooldown > 0;
  return (
    <AuthShell
      eyebrow="Account · Password"
      title="Forgot password"
      intro="Enter the email you sign in with and we’ll send you a link to choose a new password. This works for customer and staff accounts."
    >
      <form className="space-y-5" onSubmit={submit} aria-busy={submitting} noValidate={false}>
        <div className="space-y-2">
          <label htmlFor="forgot-email" className="block text-sm font-semibold text-white">
            Email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder="name@example.com"
            value={email}
            disabled={submitting}
            onChange={(event) => {
              setEmail(event.currentTarget.value);
              if (cooldown === 0) setFeedback("");
            }}
            aria-describedby={feedback ? "forgot-feedback" : undefined}
            className={AUTH_INPUT}
          />
        </div>

        <button type="submit" disabled={busy} className={AUTH_SUBMIT}>
          {submitting ? "Sending link..." : cooldown > 0 ? `Try again in ${formatWait(cooldown)}` : "Email me a link"}
        </button>

        {feedback ? (
          <p id="forgot-feedback" role="alert" className={AUTH_FEEDBACK}>
            {feedback}
          </p>
        ) : null}

        <p className="text-sm leading-6 text-white/55">
          Remembered it?{" "}
          <Link href="/login" className="font-semibold text-white underline decoration-primary underline-offset-4 hover:text-primary">
            Back to sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
