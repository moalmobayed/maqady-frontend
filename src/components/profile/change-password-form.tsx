"use client";

import { useState, type FormEvent } from "react";

function getErrorMessage(payload: unknown): string | null {
  return typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof payload.message === "string"
    ? payload.message
    : null;
}

export function ChangePasswordForm() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [hasError, setHasError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setFeedback("");
    setHasError(false);

    let response: Response;
    try {
      response = await fetch("/api/profile/password", {
        method: "PUT",
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
    } catch (error) {
      console.error("Password update request failed:", error);
      setFeedback("We couldn't reach the account service. Please try again.");
      setHasError(true);
      setIsSaving(false);
      return;
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      console.error("Password update route returned invalid JSON:", error);
      setFeedback("The account service returned an unexpected response.");
      setHasError(true);
      setIsSaving(false);
      return;
    }

    if (!response.ok) {
      setFeedback(
        getErrorMessage(payload) ?? "We couldn't change your password. Please try again.",
      );
      setHasError(true);
      setIsSaving(false);
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setFeedback("Your password has been updated.");
    setIsSaving(false);
  }

  return (
    <form onSubmit={submit} className="mt-5 grid max-w-xl gap-5">
      <label className="space-y-2 text-xs font-semibold text-white/75">
        <span>Current password</span>
        <input
          type="password"
          autoComplete="current-password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.currentTarget.value)}
          required
          maxLength={1024}
          disabled={isSaving}
          className="h-12 w-full border border-white/15 bg-[#14110f] px-4 text-sm text-white"
        />
      </label>
      <label className="space-y-2 text-xs font-semibold text-white/75">
        <span>New password</span>
        <input
          type="password"
          autoComplete="new-password"
          value={newPassword}
          onChange={(event) => setNewPassword(event.currentTarget.value)}
          required
          minLength={8}
          maxLength={1024}
          disabled={isSaving}
          className="h-12 w-full border border-white/15 bg-[#14110f] px-4 text-sm text-white"
        />
      </label>
      <button
        type="submit"
        disabled={isSaving}
        className="min-h-11 justify-self-start bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-accent disabled:cursor-wait disabled:opacity-60"
      >
        {isSaving ? "Updating..." : "Update password"}
      </button>
      {feedback && (
        <p
          role={hasError ? "alert" : "status"}
          aria-live="polite"
          className={`text-sm leading-6 ${
            hasError ? "text-red-300" : "text-emerald-300"
          }`}
        >
          {feedback}
        </p>
      )}
    </form>
  );
}
