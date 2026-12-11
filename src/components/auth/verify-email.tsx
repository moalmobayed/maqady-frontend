"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { CircleCheckBig, Link2, LoaderCircle, TriangleAlert } from "@/components/ui/icons";
import { authKeys, useAuthSessionQuery } from "@/lib/auth/queries";
import { http, toApiError, type ApiError } from "@/lib/http/client";
import { AuthResult, AuthShell, type AuthAction } from "./auth-shell";
import { useResendVerification } from "./email-verification-notice";

const LINK_TOKEN = /^[A-Za-z0-9_-]{43}$/;

type Result = { kind: "verified" } | { kind: "failed"; error: ApiError };

/**
 * One request per token for the life of the page: the token works once, so React's development
 * double-effect (or a remount) must reuse the first answer instead of spending the link twice.
 */
const attempts = new Map<string, Promise<Result>>();

function verifyOnce(token: string): Promise<Result> {
  let attempt = attempts.get(token);
  if (!attempt) {
    attempt = http
      .post("/api/auth/email-verifications", { token })
      .then((): Result => ({ kind: "verified" }))
      .catch((error: unknown): Result => ({ kind: "failed", error: toApiError(error) }));
    attempts.set(token, attempt);
  }
  return attempt;
}

type State =
  | { kind: "verifying" }
  | { kind: "verified" }
  | { kind: "invalid"; missing: boolean }
  | { kind: "limited" }
  | { kind: "error"; message: string };

function stateOf(result: Result): State {
  if (result.kind === "verified") return { kind: "verified" };
  if (result.error.code === "INVALID_TOKEN") return { kind: "invalid", missing: false };
  if (result.error.code === "RATE_LIMITED") return { kind: "limited" };
  return { kind: "error", message: result.error.message };
}

/** The page the verification email opens: verifies on load, then says how it went. */
export function VerifyEmail({ token }: { token: string | null }) {
  const valid = token !== null && LINK_TOKEN.test(token);
  const [state, setState] = useState<State>(valid ? { kind: "verifying" } : { kind: "invalid", missing: !token });
  const [attempt, setAttempt] = useState(0);
  const queryClient = useQueryClient();
  const session = useAuthSessionQuery();
  const signedInCustomer = session.data?.authenticated === true && session.data.kind === "customer";
  const resend = useResendVerification();

  useEffect(() => {
    if (!valid || !token) return;
    let active = true;
    verifyOnce(token).then((result) => {
      if (!active) return;
      setState(stateOf(result));
      if (result.kind === "verified") void queryClient.invalidateQueries({ queryKey: authKeys.session() });
    });
    return () => {
      active = false;
    };
  }, [token, valid, attempt, queryClient]);

  function retry() {
    if (!token) return;
    attempts.delete(token);
    setState({ kind: "verifying" });
    setAttempt((value) => value + 1);
  }

  let content;
  if (state.kind === "verifying") {
    content = (
      <div role="status" aria-live="polite" className="flex items-center gap-4 border border-white/15 px-5 py-7 sm:px-8">
        <LoaderCircle aria-hidden="true" className="size-8 shrink-0 animate-spin text-primary" />
        <div>
          <p className="font-cinema-display text-2xl font-bold uppercase text-white">Verifying your email</p>
          <p className="mt-1 text-sm text-white/60">This only takes a moment.</p>
        </div>
      </div>
    );
  } else if (state.kind === "verified") {
    content = (
      <AuthResult
        tone="success"
        icon={<CircleCheckBig aria-hidden="true" className="size-7" />}
        heading="Email verified"
        actions={
          signedInCustomer
            ? [
                { label: "Go to your profile", href: "/profile" },
                { label: "Browse movies", href: "/movies" },
              ]
            : [
                { label: "Sign in", href: "/login" },
                { label: "Browse movies", href: "/movies" },
              ]
        }
      >
        <p>Thanks! Your email address is confirmed, so your tickets and booking updates will reach you.</p>
      </AuthResult>
    );
  } else if (state.kind === "invalid") {
    const alreadyVerified =
      signedInCustomer && session.data?.authenticated === true && session.data.emailVerified === true;
    const actions: AuthAction[] = alreadyVerified
      ? [{ label: "Go to your profile", href: "/profile" }]
      : signedInCustomer
        ? [
            {
              label: resend.sent ? "New link sent" : resend.busy ? "Sending..." : "Send a new link",
              onClick: () => void resend.send(),
              busy: resend.busy || resend.sent || resend.cooldown > 0,
            },
            { label: "Go to your profile", href: "/profile" },
          ]
        : [
            { label: "Sign in to get a new link", href: "/login?returnTo=%2Fprofile" },
            { label: "Back to home", href: "/" },
          ];
    content = (
      <AuthResult
        tone={alreadyVerified ? "success" : "warn"}
        role={alreadyVerified ? "status" : "alert"}
        icon={
          alreadyVerified ? (
            <CircleCheckBig aria-hidden="true" className="size-7" />
          ) : (
            <Link2 aria-hidden="true" className="size-7" />
          )
        }
        heading={alreadyVerified ? "Already verified" : state.missing ? "Link incomplete" : "Link expired"}
        code={alreadyVerified ? undefined : state.missing ? "No token in link" : "Invalid or used link"}
        actions={actions}
      >
        <p>
          {alreadyVerified
            ? "Your email address is already confirmed. There’s nothing else to do."
            : state.missing
              ? "This page opens from the link in your verification email. Open the email again, or copy the whole link into the address bar."
              : "This verification link has expired, was already used, or a newer one replaced it. Links work for 24 hours."}
        </p>
        {resend.message ? (
          <p role="status" className="mt-3 text-sm leading-6 text-white/60">
            {resend.message}
          </p>
        ) : null}
      </AuthResult>
    );
  } else if (state.kind === "limited") {
    content = (
      <AuthResult
        tone="warn"
        role="alert"
        icon={<TriangleAlert aria-hidden="true" className="size-7" />}
        heading="Slow down a moment"
        actions={[{ label: "Try again", onClick: retry }]}
      >
        <p>Too many attempts from this connection. Wait a minute, then try again. Your link still works.</p>
      </AuthResult>
    );
  } else {
    content = (
      <AuthResult
        tone="error"
        role="alert"
        icon={<TriangleAlert aria-hidden="true" className="size-7" />}
        heading="Couldn’t verify"
        actions={[{ label: "Try again", onClick: retry }]}
      >
        <p>{state.message}</p>
      </AuthResult>
    );
  }

  return (
    <AuthShell eyebrow="Account · Email" title="Verify email">
      {content}
    </AuthShell>
  );
}
