"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { isAuthCustomer, type AuthCustomer } from "@/lib/auth/types";

type ProfileDetailsFormProps = {
  customer: AuthCustomer;
};

function getErrorMessage(payload: unknown): string | null {
  return typeof payload === "object" &&
    payload !== null &&
    "message" in payload &&
    typeof payload.message === "string"
    ? payload.message
    : null;
}

export function ProfileDetailsForm({ customer }: ProfileDetailsFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState(customer.fullName);
  const [phone, setPhone] = useState(customer.phone ?? "");
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [hasError, setHasError] = useState(false);
  const fieldClassName =
    "h-12 w-full border border-white/15 bg-[#14110f] px-4 text-sm text-white";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setFeedback("");
    setHasError(false);

    let response: Response;
    try {
      response = await fetch("/api/profile", {
        method: "PATCH",
        cache: "no-store",
        credentials: "same-origin",
        headers: {
          accept: "application/json",
          "content-type": "application/json",
        },
        body: JSON.stringify({ fullName, phone: phone.trim() || null }),
      });
    } catch (error) {
      console.error("Profile update request failed:", error);
      setFeedback("We couldn't reach the account service. Please try again.");
      setHasError(true);
      setIsSaving(false);
      return;
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch (error) {
      console.error("Profile update route returned invalid JSON:", error);
      setFeedback("The account service returned an unexpected response.");
      setHasError(true);
      setIsSaving(false);
      return;
    }

    if (!response.ok) {
      setFeedback(
        getErrorMessage(payload) ?? "We couldn't update your profile. Please try again.",
      );
      setHasError(true);
      setIsSaving(false);
      return;
    }

    if (
      typeof payload !== "object" ||
      payload === null ||
      !("customer" in payload) ||
      !isAuthCustomer(payload.customer)
    ) {
      console.error("Profile update route returned an invalid customer.");
      setFeedback("The account service returned incomplete profile information.");
      setHasError(true);
      setIsSaving(false);
      return;
    }

    setFullName(payload.customer.fullName);
    setPhone(payload.customer.phone ?? "");
    setFeedback("Your profile has been updated.");
    setIsSaving(false);
    router.refresh();
  }

  return (
    <form onSubmit={submit}>
      <p id="profile-edit-note" className="mt-4 text-sm leading-6 text-white/50">
        Update your full name and mobile number. Email address cannot be changed here.
      </p>
      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <label className="space-y-2 text-xs font-semibold text-white/75 sm:col-span-2">
          <span>Full name</span>
          <input
            type="text"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.currentTarget.value)}
            required
            minLength={2}
            maxLength={100}
            disabled={isSaving}
            aria-describedby="profile-edit-note"
            className={fieldClassName}
          />
        </label>
        <label className="space-y-2 text-xs font-semibold text-white/75 sm:col-span-2">
          <span>Mobile number</span>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(event) => setPhone(event.currentTarget.value)}
            placeholder="01012345678"
            maxLength={20}
            disabled={isSaving}
            aria-describedby="profile-phone-note"
            className={fieldClassName}
          />
          <span id="profile-phone-note" className="block font-normal text-white/45">
            Optional. We text your tickets here. Leave it empty to remove it.
          </span>
        </label>
        <label className="space-y-2 text-xs font-semibold text-white/75 sm:col-span-2">
          <span>Email</span>
          <span className="relative block">
            <input
              type="email"
              value={customer.email}
              readOnly
              aria-describedby="profile-edit-note"
              className={`${fieldClassName} pr-28`}
            />
            <span
              className={`absolute inset-y-0 right-3 inline-flex items-center gap-1.5 text-xs ${
                customer.emailVerified ? "text-emerald-400" : "text-white/45"
              }`}
            >
              {customer.emailVerified ? "Verified" : "Not verified"}
            </span>
          </span>
        </label>
      </div>
      <button
        type="submit"
        disabled={isSaving}
        className="mt-5 min-h-11 bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-accent disabled:cursor-wait disabled:opacity-60"
      >
        {isSaving ? "Saving..." : "Save changes"}
      </button>
      {feedback && (
        <p
          role={hasError ? "alert" : "status"}
          aria-live="polite"
          className={`mt-4 text-sm leading-6 ${
            hasError ? "text-red-300" : "text-emerald-300"
          }`}
        >
          {feedback}
        </p>
      )}
    </form>
  );
}
