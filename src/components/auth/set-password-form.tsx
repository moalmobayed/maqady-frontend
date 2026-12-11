"use client";

import { useState, type FormEvent } from "react";
import { Check, CircleCheckBig, Link2, ShieldCheck, TriangleAlert } from "@/components/ui/icons";
import { http, toApiError } from "@/lib/http/client";
import {
  AUTH_FEEDBACK,
  AUTH_SUBMIT,
  AuthResult,
  AuthShell,
  PasswordField,
  formatWait,
  retryAfterOf,
  useCooldown,
} from "./auth-shell";

type Audience = "customer" | "staff";

const LINK_TOKEN = /^[A-Za-z0-9_-]{43}$/;

const COPY = {
  customer: {
    eyebrow: "Account · Password",
    title: "Set a new password",
    intro: "Choose a new password for your Maqady account. You’ll be signed out on every device and can sign in again straight away.",
    endpoint: "/api/auth/password-resets",
    submit: "Save new password",
    doneHeading: "Password changed",
    doneBody: "Your new password is saved and your email is confirmed. For your security you were signed out everywhere, so sign in again with the new password.",
    signIn: "/login",
  },
  staff: {
    eyebrow: "Staff · Maqady Admin",
    title: "Set your password",
    intro: "Choose the password for your Maqady staff account. This page works for a new invitation and for a password reset.",
    endpoint: "/api/auth/staff-password-setups",
    submit: "Set password",
    doneHeading: "Password set",
    doneBody: "Your staff password is saved. Sign in with your email and the new password to open the dashboard.",
    signIn: "/login?returnTo=%2Fadmin",
  },
} as const;

type Outcome = "form" | "done" | "invalid" | "blocked" | "deactivated";

function Rule({ met, children }: { met: boolean; children: string }) {
  return (
    <li className={`flex items-center gap-2 ${met ? "text-[#7FE0AE]" : "text-white/55"}`}>
      <span
        aria-hidden="true"
        className={`flex size-4 items-center justify-center border ${met ? "border-[#3FBF7F] bg-[#3FBF7F]/15" : "border-white/30"}`}
      >
        {met ? <Check className="size-3" /> : null}
      </span>
      <span>
        {children}
        <span className="sr-only">{met ? " (done)" : " (not yet)"}</span>
      </span>
    </li>
  );
}

/**
 * The page an emailed password link opens: a customer reset (`/reset-password`) or a staff invite
 * or reset (`/admin/set-password`). Each link works once; a used, expired or replaced one says so
 * and offers a new link.
 */
export function SetPasswordForm({ audience, token }: { audience: Audience; token: string | null }) {
  const copy = COPY[audience];
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [outcome, setOutcome] = useState<Outcome>(token && LINK_TOKEN.test(token) ? "form" : "invalid");
  const [cooldown, startCooldown] = useCooldown();

  const longEnough = password.length >= 8 && password.length <= 128;
  const hasDigit = /[0-9]/.test(password);
  const matches = password.length > 0 && password === confirm;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!longEnough || !hasDigit) {
      setFeedback("Use 8 to 128 characters, including at least one number.");
      return;
    }
    if (!matches) {
      setFeedback("The two passwords don’t match.");
      return;
    }
    setSubmitting(true);
    setFeedback("");
    try {
      await http.post(copy.endpoint, { token, password });
      setPassword("");
      setConfirm("");
      setOutcome("done");
    } catch (error) {
      const apiError = toApiError(error);
      if (apiError.code === "INVALID_TOKEN") setOutcome("invalid");
      else if (apiError.code === "ACCOUNT_BLOCKED") setOutcome("blocked");
      else if (apiError.code === "ACCOUNT_DEACTIVATED") setOutcome("deactivated");
      else if (apiError.code === "RATE_LIMITED") {
        const wait = retryAfterOf(apiError.details);
        startCooldown(wait);
        setFeedback(`Too many attempts. Try again in ${formatWait(wait)}.`);
      } else setFeedback(apiError.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (outcome === "done") {
    return (
      <AuthShell eyebrow={copy.eyebrow} title={copy.title}>
        <AuthResult
          tone="success"
          icon={<CircleCheckBig aria-hidden="true" className="size-7" />}
          heading={copy.doneHeading}
          actions={[{ label: "Sign in", href: copy.signIn }]}
        >
          <p>{copy.doneBody}</p>
        </AuthResult>
      </AuthShell>
    );
  }

  if (outcome === "invalid") {
    const missing = !token;
    return (
      <AuthShell eyebrow={copy.eyebrow} title={copy.title}>
        <AuthResult
          tone="warn"
          role="alert"
          icon={<Link2 aria-hidden="true" className="size-7" />}
          heading={missing ? "Link incomplete" : "Link expired"}
          code={missing ? "No token in link" : "Invalid or used link"}
          actions={[
            { label: "Request a new link", href: "/forgot-password" },
            { label: "Back to sign in", href: "/login" },
          ]}
        >
          <p>
            {missing
              ? "This page opens from the link in your email. Open the latest email again, or copy the whole link into the address bar."
              : "This link has expired, was already used, or a newer one replaced it. Links work once, for 1 hour."}
          </p>
          {audience === "staff" ? (
            <p className="mt-3 text-sm leading-6 text-white/55">
              Opening an invitation? Invitations can’t be renewed here: ask an admin to resend it from Staff.
            </p>
          ) : (
            <p className="mt-3 text-sm leading-6 text-white/55">Request a new link and use the most recent email.</p>
          )}
        </AuthResult>
      </AuthShell>
    );
  }

  if (outcome === "blocked" || outcome === "deactivated") {
    return (
      <AuthShell eyebrow={copy.eyebrow} title={copy.title}>
        <AuthResult
          tone="error"
          role="alert"
          icon={<TriangleAlert aria-hidden="true" className="size-7" />}
          heading={outcome === "blocked" ? "Account blocked" : "Account deactivated"}
          actions={[{ label: "Back to home", href: "/" }]}
        >
          <p>
            {outcome === "blocked"
              ? "This account can’t be changed right now. Please contact the cinema for help."
              : "This staff account was deactivated. Ask an admin to restore it."}
          </p>
        </AuthResult>
      </AuthShell>
    );
  }

  return (
    <AuthShell eyebrow={copy.eyebrow} title={copy.title} intro={copy.intro}>
      <form className="space-y-5" onSubmit={submit} aria-busy={submitting}>
        <PasswordField
          id="new-password"
          name="password"
          label="New password"
          value={password}
          onChange={(value) => {
            setPassword(value);
            if (cooldown === 0) setFeedback("");
          }}
          disabled={submitting}
          describedBy="password-rules"
          autoFocus
        />
        <ul id="password-rules" className="grid gap-1.5 font-mono text-xs uppercase tracking-[0.08em] sm:grid-cols-3">
          <Rule met={longEnough}>8+ characters</Rule>
          <Rule met={hasDigit}>One number</Rule>
          <Rule met={matches}>Passwords match</Rule>
        </ul>
        <PasswordField
          id="confirm-password"
          name="confirmPassword"
          label="Confirm new password"
          value={confirm}
          onChange={(value) => {
            setConfirm(value);
            if (cooldown === 0) setFeedback("");
          }}
          disabled={submitting}
          invalid={confirm.length > 0 && !matches}
        />

        <button type="submit" disabled={submitting || cooldown > 0} className={AUTH_SUBMIT}>
          {submitting ? "Saving..." : cooldown > 0 ? `Try again in ${formatWait(cooldown)}` : copy.submit}
        </button>

        {feedback ? (
          <p role="alert" className={AUTH_FEEDBACK}>
            {feedback}
          </p>
        ) : null}

        <p className="flex items-center gap-3 text-sm leading-6 text-white/50">
          <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-white/55" />
          This link works once. After saving, sign in with the new password.
        </p>
      </form>
    </AuthShell>
  );
}
