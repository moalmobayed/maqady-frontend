"use client";

import {
  Eye,
  EyeOff,
  LayoutDashboard,
  ShieldCheck,
  UserRound,
} from "@/components/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { getBrowserReturnTo, getSafeReturnTo } from "@/lib/auth/return-to";
import { useAuthMutation, useAuthSessionQuery } from "@/lib/auth/queries";

/** Shared demo accounts, so visitors can try both sides of Maqady in one click. */
const DEMO_PASSWORD = "12345678";
const DEMO_ACCOUNTS = [
  {
    kind: "customer",
    label: "Sign in as customer",
    email: "customer.maqady@gmail.com",
    Icon: UserRound,
  },
  {
    kind: "admin",
    label: "Sign in as admin",
    email: "admin.maqady@gmail.com",
    Icon: LayoutDashboard,
  },
] as const;

type AccountAccessFormProps = {
  mode: "sign-in" | "create-account";
};

export function AccountAccessForm({ mode }: AccountAccessFormProps) {
  const isCreateAccount = mode === "create-account";
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [demoKind, setDemoKind] = useState<string | null>(null);
  const router = useRouter();
  const showToast = useToast();
  const sessionQuery = useAuthSessionQuery();
  const authMutation = useAuthMutation();
  const isSubmitting = authMutation.isPending;
  const isCheckingSession = sessionQuery.isPending;
  const sessionCheckError = sessionQuery.isError
    ? "We couldn't verify your session. Please refresh and try again."
    : "";

  // Set once this form signs someone in, so the "already signed in" redirect below doesn't race
  // finishSignIn's own destination (a new account goes to its profile, not the home page).
  const finishingRef = useRef(false);

  useEffect(() => {
    if (finishingRef.current) return;
    if (!isCheckingSession && sessionQuery.data?.authenticated) {
      router.replace(
        sessionQuery.data.kind === "staff"
          ? "/admin"
          : (getSafeReturnTo(
              new URLSearchParams(window.location.search).get("returnTo"),
            ) ?? "/"),
      );
      router.refresh();
    }
  }, [isCheckingSession, router, sessionQuery.data]);

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const email = formData.get("email");
    const password = formData.get("password");
    const fullName = formData.get("fullName");
    const rememberMe = formData.get("rememberMe") === "on";

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      (isCreateAccount && typeof fullName !== "string")
    ) {
      setFeedback("Please complete all required fields.");
      return;
    }

    setFeedback("");
    const fullNameValue =
      isCreateAccount && typeof fullName === "string" ? fullName : "";
    authMutation.mutate(
      isCreateAccount
        ? {
            mode: "create-account",
            fullName: fullNameValue,
            email,
            password,
          }
        : { mode: "sign-in", email, password, rememberMe },
      {
        onSuccess: (signedIn) => {
          form.reset();
          finishSignIn(signedIn.kind, email);
        },
        onError: (error) => {
          setFeedback(error.message);
        },
      },
    );
  }

  function signInAsDemo(account: (typeof DEMO_ACCOUNTS)[number]) {
    setFeedback("");
    setDemoKind(account.kind);
    authMutation.mutate(
      {
        mode: "sign-in",
        email: account.email,
        password: DEMO_PASSWORD,
        rememberMe: false,
      },
      {
        onSuccess: (signedIn) => finishSignIn(signedIn.kind),
        onError: (error) => setFeedback(error.message),
        onSettled: () => setDemoKind(null),
      },
    );
  }

  function finishSignIn(kind: string, email?: string) {
    finishingRef.current = true;
    setPasswordVisible(false);
    const returnTo = getBrowserReturnTo();
    showToast({
      title: isCreateAccount ? "Account created" : "Welcome back",
      message: isCreateAccount
        ? `We’ve emailed a verification link to ${email ?? "your address"}. Check your inbox, and your spam folder too.`
        : "You have signed in successfully.",
      variant: "success",
    });
    const destination =
      kind === "staff"
        ? "/admin"
        : isCreateAccount
          ? (returnTo ?? "/profile")
          : // An explicit ?returnTo= (a booking step, a session that expired) wins.
            (getSafeReturnTo(
              new URLSearchParams(window.location.search).get("returnTo"),
            ) ?? "/");
    router.replace(destination);
    router.refresh();
  }

  function preserveReturnTo(
    event: MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    const returnTo = getBrowserReturnTo();
    if (!returnTo) return;

    event.preventDefault();
    router.push(`${href}?returnTo=${encodeURIComponent(returnTo)}`);
  }

  if (isCheckingSession || sessionCheckError) {
    return (
      <main
        aria-busy={isCheckingSession}
        className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-[1080px] flex-1 items-center px-5 py-12 pt-28 sm:px-8"
      >
        {sessionCheckError && (
          <p
            role="alert"
            className="mx-auto border border-amber-200/20 bg-amber-200/[0.06] px-4 py-3 text-sm leading-6 text-amber-50/85"
          >
            {sessionCheckError}
          </p>
        )}
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-[calc(100svh-5rem)] w-full max-w-[1080px] flex-1 items-center px-5 py-12 pt-28 sm:px-8">
      <section
        aria-label={
          isCreateAccount ? "Create your Maqady account" : "Sign in to Maqady"
        }
        className="mx-auto w-full max-w-[760px]"
      >
        <nav
          aria-label="Account access"
          className="relative grid grid-cols-2 border-b border-white/15"
        >
          <Link
            href="/login"
            onClick={(event) => preserveReturnTo(event, "/login")}
            aria-current={!isCreateAccount ? "page" : undefined}
            className={`flex min-h-16 items-center justify-center px-2 pb-[3px] font-cinema-display text-lg font-bold uppercase tracking-wide transition-colors sm:text-2xl ${
              !isCreateAccount
                ? "text-white"
                : "text-white/50 hover:text-white/80"
            }`}
          >
            Sign in
          </Link>
          <Link
            href="/register"
            onClick={(event) => preserveReturnTo(event, "/register")}
            aria-current={isCreateAccount ? "page" : undefined}
            className={`flex min-h-16 items-center justify-center px-2 pb-[3px] font-cinema-display text-lg font-bold uppercase tracking-wide transition-colors sm:text-2xl ${
              isCreateAccount
                ? "text-white"
                : "text-white/50 hover:text-white/80"
            }`}
          >
            Create account
          </Link>
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute -bottom-px left-0 h-[3px] w-1/2 bg-primary transition-transform duration-300 ease-in-out motion-reduce:transition-none ${
              isCreateAccount ? "translate-x-full" : "translate-x-0"
            }`}
          />
        </nav>

        <form
          className="mt-7 space-y-5"
          onSubmit={submitForm}
          aria-busy={isSubmitting}
          aria-label={isCreateAccount ? "Create account form" : "Sign-in form"}
        >
          {!isCreateAccount && (
            <div className="border border-primary/40 bg-primary/[0.04] p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/55">
                Demo accounts
              </p>
              <p className="mt-1 text-sm leading-6 text-white/60">
                Try Maqady in one click. Both use the password {DEMO_PASSWORD}.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.kind}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => signInAsDemo(account)}
                    className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-none border border-white/25 bg-black/30 p-4 text-center transition-colors hover:border-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-44"
                  >
                    <account.Icon
                      aria-hidden="true"
                      className="size-9 shrink-0 text-primary"
                    />
                    <span className="block text-base font-bold uppercase tracking-wider text-white sm:text-lg">
                      {demoKind === account.kind
                        ? "Signing in..."
                        : account.label}
                    </span>
                    <span className="block max-w-full break-all text-xs text-white/55">
                      {account.email}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {isCreateAccount && (
            <div className="space-y-2">
              <label
                htmlFor="full-name"
                className="block text-sm font-semibold text-white"
              >
                Full name
              </label>
              <input
                id="full-name"
                name="fullName"
                type="text"
                autoComplete="name"
                required
                minLength={2}
                maxLength={100}
                placeholder="As it appears on your card"
                disabled={isSubmitting}
                onChange={() => setFeedback("")}
                className="h-[68px] w-full border border-white/20 bg-[#14110f] px-5 text-base text-white placeholder:text-white/45 focus-visible:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary sm:text-lg"
              />
            </div>
          )}

          <div className="space-y-2">
            <label
              htmlFor="email"
              className="block text-sm font-semibold text-white"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="name@example.com"
              disabled={isSubmitting}
              onChange={() => setFeedback("")}
              className="h-[68px] w-full border border-white/20 bg-[#14110f] px-5 text-base text-white placeholder:text-white/45 focus-visible:border-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-primary sm:text-lg"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-4">
              <label
                htmlFor="password"
                className="block text-sm font-semibold text-white"
              >
                Password
              </label>
              {!isCreateAccount && (
                <Link
                  href="/forgot-password"
                  className="text-sm font-semibold text-white/70 underline decoration-primary/70 underline-offset-4 transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="flex h-[68px] border border-white/20 bg-[#14110f] focus-within:border-primary focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-offset-0 focus-within:outline-primary">
              <input
                id="password"
                name="password"
                type={passwordVisible ? "text" : "password"}
                autoComplete={
                  isCreateAccount ? "new-password" : "current-password"
                }
                required
                minLength={isCreateAccount ? 8 : undefined}
                placeholder={
                  isCreateAccount ? "At least 8 characters" : "Your password"
                }
                disabled={isSubmitting}
                onChange={() => setFeedback("")}
                className="min-w-0 flex-1 bg-transparent px-5 text-base text-white placeholder:text-white/45 focus-visible:outline-none sm:text-lg"
              />
              <button
                type="button"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                aria-pressed={passwordVisible}
                disabled={isSubmitting}
                onClick={() => setPasswordVisible((visible) => !visible)}
                className="inline-flex w-[68px] shrink-0 items-center justify-center border-l border-white/15 text-white/75 transition hover:bg-white/[0.04] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-primary"
              >
                {passwordVisible ? (
                  <EyeOff aria-hidden="true" className="size-5" />
                ) : (
                  <Eye aria-hidden="true" className="size-5" />
                )}
              </button>
            </div>
          </div>

          {!isCreateAccount && (
            <label
              htmlFor="remember-me"
              className="flex cursor-pointer items-center gap-3 text-sm text-white/80"
            >
              <input
                id="remember-me"
                name="rememberMe"
                type="checkbox"
                disabled={isSubmitting}
                className="size-5 cursor-pointer accent-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
              <span>
                Remember me
                <span className="block text-xs text-white/50">
                  Stay signed in for 30 days. Leave unticked on a shared device.
                </span>
              </span>
            </label>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex h-[76px] w-full items-center justify-center bg-primary px-5 text-lg font-bold text-primary-foreground transition-colors hover:bg-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none sm:text-xl"
          >
            {isSubmitting
              ? isCreateAccount
                ? "Creating account..."
                : "Signing in..."
              : isCreateAccount
                ? "Create account"
                : "Sign in"}
          </button>

          {feedback && (
            <p
              id="account-access-feedback"
              role="status"
              aria-live="polite"
              className="border border-amber-200/20 bg-amber-200/[0.06] px-4 py-3 text-sm leading-6 text-amber-50/85"
            >
              {feedback}
            </p>
          )}

          <p className="flex items-center gap-3 text-sm leading-6 text-white/50">
            <ShieldCheck
              aria-hidden="true"
              className="size-5 shrink-0 text-white/55"
            />
            When signed in, session tokens are stored in HTTP-only cookies and
            are not exposed to page scripts.
          </p>
        </form>
      </section>
    </main>
  );
}
