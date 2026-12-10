"use client";

import { LogOut } from "@/components/ui/icons";
import type { AxiosResponse } from "axios";
import { useState } from "react";
import { http } from "@/lib/http/client";

type SignOutButtonProps = {
  redirectTo?: "/#signed-out" | "/login";
  className?: string;
};

const defaultClassName =
  "flex min-h-14 w-full items-center justify-between gap-3 whitespace-nowrap border-l-2 border-transparent px-3 text-left text-sm text-white/70 transition hover:border-white/15 hover:bg-white/[0.03] hover:text-white disabled:cursor-wait disabled:opacity-60";

export function SignOutButton({
  redirectTo = "/#signed-out",
  className = defaultClassName,
}: SignOutButtonProps) {
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function signOut() {
    setIsSigningOut(true);
    setErrorMessage("");

    let response: AxiosResponse<unknown>;
    try {
      response = await http.post<unknown>("/api/auth/logout", undefined, {
        validateStatus: () => true,
      });
    } catch (error) {
      console.error("Sign-out request failed:", error);
      setErrorMessage("We couldn't sign you out. Please try again.");
      setIsSigningOut(false);
      return;
    }

    if (response.status < 200 || response.status >= 300) {
      console.error("Sign-out request returned an unsuccessful response:", {
        status: response.status,
      });
      setErrorMessage("We couldn't sign you out. Please try again.");
      setIsSigningOut(false);
      return;
    }

    window.location.replace(redirectTo);
  }

  return (
    <>
      <button
        type="button"
        onClick={signOut}
        disabled={isSigningOut}
        aria-busy={isSigningOut}
        className={className}
      >
        <span className="flex items-center gap-3 whitespace-nowrap">
          <LogOut aria-hidden="true" className="size-4 shrink-0" />
          <span>{isSigningOut ? "Signing out..." : "Sign out"}</span>
        </span>
      </button>
      {errorMessage && (
        <p role="alert" className="px-3 text-sm leading-5 text-red-300">
          {errorMessage}
        </p>
      )}
    </>
  );
}
