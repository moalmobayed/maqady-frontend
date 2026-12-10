import type { AdminPaymentMoney } from "@/lib/admin/payments/types";

export function formatPaymentLabel(value: string) {
  return value
    .split(/[._\s-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatPaymentAmount(value: AdminPaymentMoney) {
  const formattedAmount = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 2,
  }).format(value.amount / 100);
  return `${value.currency} ${formattedAmount}`;
}

export function formatPaymentTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    hour12: true,
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function formatPaymentTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    hour: "numeric",
    hour12: true,
    minute: "2-digit",
    timeZone: "Africa/Cairo",
  }).format(new Date(value));
}

export function formatPaymentDateOnly(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

export function formatPaymentRate(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "percent",
    maximumFractionDigits: 2,
  }).format(value);
}

export function paymentStatusStyle(status: string) {
  switch (status.toLowerCase()) {
    case "succeeded":
      return "bg-emerald-400/[0.12] text-emerald-300";
    case "pending":
      return "bg-amber-400/[0.12] text-amber-200";
    case "failed":
      return "bg-rose-400/[0.12] text-rose-300";
    case "refunded":
      return "bg-sky-400/[0.12] text-sky-200";
    default:
      return "bg-white/[0.08] text-stone-300";
  }
}
