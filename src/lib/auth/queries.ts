"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { http } from "@/lib/http/client";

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
  /** A customer's email and whether it is verified; null for staff. */
  email?: string | null;
  emailVerified?: boolean | null;
};

export function useAuthSessionQuery() {
  return useQuery({
    queryKey: authKeys.session(),
    queryFn: async (): Promise<AuthSessionPayload> => {
      const response = await http.get<unknown>("/api/auth/session", {
        validateStatus: () => true,
      });
      if (response.status < 200 || response.status >= 300) {
        throw new Error("The session service could not be reached.");
      }
      const payload = response.data;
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
      const email = "email" in payload && typeof payload.email === "string" ? payload.email : null;
      const emailVerified =
        "emailVerified" in payload && typeof payload.emailVerified === "boolean" ? payload.emailVerified : null;
      return { authenticated: true, kind: payload.kind, email, emailVerified };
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
      const response = await http.post<unknown>(
        isCreateAccount ? "/api/auth/registrations" : "/api/auth/sessions",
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
        { validateStatus: () => true },
      );

      const payload = response.data;
      if (response.status < 200 || response.status >= 300) {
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
