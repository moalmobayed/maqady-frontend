"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
};

export type AuthSessionPayload = {
  authenticated: false;
  kind: null;
} | {
  authenticated: true;
  kind: "customer" | "staff";
};

export function useAuthSessionQuery() {
  return useQuery({
    queryKey: authKeys.session(),
    queryFn: async (): Promise<AuthSessionPayload> => {
      const response = await fetch("/api/auth/session", {
        cache: "no-store",
        credentials: "same-origin",
        headers: { accept: "application/json" },
      });
      if (!response.ok) {
        throw new Error("The session service could not be reached.");
      }
      const payload: unknown = await response.json();
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("authenticated" in payload) ||
        typeof payload.authenticated !== "boolean"
      ) {
        throw new Error("The session service returned an invalid response.");
      }
      if (!payload.authenticated) {
        return { authenticated: false, kind: null };
      }
      if (
        !("kind" in payload) ||
        (payload.kind !== "customer" && payload.kind !== "staff")
      ) {
        throw new Error("The session service returned an invalid account kind.");
      }
      return { authenticated: true, kind: payload.kind };
    },
    staleTime: 60_000,
  });
}

type AuthMutationInput =
  | { mode: "sign-in"; email: string; password: string; rememberMe: boolean }
  | { mode: "create-account"; fullName: string; email: string; password: string };

/** Who signed in: a customer, or a staff member (the one sign-in serves both). */
type AuthMutationSuccess = {
  kind: "customer" | "staff";
  fullName: string;
};

export function useAuthMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (input: AuthMutationInput): Promise<AuthMutationSuccess> => {
      const isCreateAccount = input.mode === "create-account";
      const response = await fetch(
        isCreateAccount ? "/api/auth/registrations" : "/api/auth/sessions",
        {
          method: "POST",
          cache: "no-store",
          credentials: "same-origin",
          headers: {
            accept: "application/json",
            "content-type": "application/json",
          },
          body: JSON.stringify(
            isCreateAccount
              ? {
                  fullName: input.fullName,
                  email: input.email,
                  password: input.password,
                }
              : {
                  email: input.email,
                  password: input.password,
                  rememberMe: input.rememberMe,
                },
          ),
        },
      );

      const payload: unknown = await response.json();
      if (!response.ok) {
        const message =
          typeof payload === "object" &&
          payload !== null &&
          "message" in payload &&
          typeof payload.message === "string"
            ? payload.message
            : "We couldn't complete your request. Please try again.";
        throw new Error(message);
      }
      if (
        typeof payload !== "object" ||
        payload === null ||
        !("kind" in payload) ||
        (payload.kind !== "customer" && payload.kind !== "staff") ||
        !("fullName" in payload) ||
        typeof payload.fullName !== "string"
      ) {
        throw new Error("The authentication service returned an unexpected response.");
      }
      return { kind: payload.kind, fullName: payload.fullName };
    },
    onSuccess: (session) => {
      queryClient.setQueryData(authKeys.session(), {
        authenticated: true,
        kind: session.kind,
      });
    },
  });
}
