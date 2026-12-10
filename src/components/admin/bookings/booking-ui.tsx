import { CreditCard, Smartphone, Store, type LucideIcon } from "@/components/ui/icons";
import type {
  BookingPaymentStatus,
  BookingStatus,
  Money,
  Payment,
  PaymentMethod,
} from "@/lib/admin/bookings/types";

const ZONE = "Africa/Cairo";

export const BOOKINGS_KEY = ["admin", "bookings"] as const;
export const bookingKey = (reference: string) => ["admin", "booking", reference] as const;

export function egp(money: Money | null | undefined): string {
  if (!money) return "—";
  const pounds = money.amount / 100;
  return `EGP ${new Intl.NumberFormat("en-US", {
    minimumFractionDigits: Number.isInteger(pounds) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(pounds)}`;
}

/** "Thu 15 Oct · 19:30", in Cairo time. */
export function showDateTime(iso: string): string {
  const date = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: ZONE })
    .format(new Date(iso))
    .replace(",", "");
  return `${date} · ${time(iso)}`;
}

export function time(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: ZONE }).format(
    new Date(iso),
  );
}

/** "15 Oct 22:15", in Cairo time. */
export function stamp(iso: string): string {
  const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: ZONE }).format(new Date(iso));
  return `${day} ${time(iso)}`;
}

/** A cinema date ("2026-10-15") as "Thu 15 Oct". */
export function cinemaDay(date: string): string {
  return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`))
    .replace(",", "");
}

/** Seat labels in hall order: by row, then by number ("C9, C10", not "C10, C9"). */
export function sortSeats(labels: string[]): string[] {
  return [...labels].sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
}

/** A short seat list: "D3, D4" or "F7–F12" for more than three. */
export function seatsText(labels: string[]): string {
  if (labels.length === 0) return "—";
  return labels.length > 3 ? `${labels[0]}–${labels[labels.length - 1]}` : labels.join(", ");
}

export function hallShort(name: string): string {
  return name.replace(/^Hall\s+/i, "H");
}

export const STATUS_LABEL: Record<BookingStatus, string> = {
  held: "Held",
  confirmed: "Confirmed",
  completed: "Completed",
  failed: "Failed",
  abandoned: "Abandoned",
  refunded: "Refunded",
};

const STATUS_CLASS: Record<BookingStatus, string> = {
  held: "bg-amber-400/[0.14] text-amber-200",
  confirmed: "bg-emerald-500/[0.14] text-emerald-300",
  completed: "bg-white/[0.08] text-stone-300",
  failed: "bg-rose-500/[0.14] text-rose-300",
  abandoned: "bg-white/[0.06] text-stone-400",
  refunded: "bg-sky-400/[0.14] text-sky-200",
};

const DOT_CLASS: Record<BookingStatus, string> = {
  held: "bg-amber-300 animate-pulse",
  confirmed: "bg-emerald-300",
  completed: "bg-stone-300",
  failed: "bg-rose-300",
  abandoned: "bg-stone-500",
  refunded: "bg-sky-200",
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span
      className={`inline-flex h-[26px] items-center gap-2 whitespace-nowrap px-2.5 text-xs font-semibold ${STATUS_CLASS[status]}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${DOT_CLASS[status]}`} />
      {STATUS_LABEL[status]}
    </span>
  );
}

export const PAYMENT_STATUS_LABEL: Record<BookingPaymentStatus, string> = {
  unpaid: "Unpaid",
  processing: "Processing",
  declined: "Declined",
  paid: "Paid",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_CLASS: Record<BookingPaymentStatus, string> = {
  unpaid: "text-amber-200",
  processing: "text-amber-200",
  declined: "text-rose-300",
  paid: "text-emerald-300",
  refunded: "text-sky-200",
};

export const METHOD_LABEL: Record<PaymentMethod, string> = {
  card: "Card",
  wallet: "Wallet",
  cash: "Cash",
  card_terminal: "Card terminal",
};

export const METHOD_ICON: Record<PaymentMethod, LucideIcon> = {
  card: CreditCard,
  wallet: Smartphone,
  cash: Store,
  card_terminal: Store,
};

const BRAND: Record<string, string> = { visa: "Visa", mastercard: "Mastercard", meeza: "Meeza" };
const WALLET: Record<string, string> = { apple_pay: "Apple Pay", google_pay: "Google Pay" };

/** "Visa •• 4242", "Apple Pay", "Box office · Cash"; "—" before any payment. */
export function paymentLabel(payment: Pick<Payment, "method" | "card" | "walletType"> | null): string {
  if (!payment) return "—";
  if (payment.method === "card" && payment.card) return `${BRAND[payment.card.brand] ?? "Card"} •• ${payment.card.last4}`;
  if (payment.method === "wallet" && payment.walletType) return WALLET[payment.walletType] ?? "Wallet";
  if (payment.method === "cash" || payment.method === "card_terminal") return `Box office · ${METHOD_LABEL[payment.method]}`;
  return METHOD_LABEL[payment.method];
}

export function MethodIcon({ method, className = "size-3.5" }: { method: PaymentMethod; className?: string }) {
  const Icon = METHOD_ICON[method];
  return <Icon aria-hidden="true" className={className} />;
}

const ACTIVITY_LABEL: Record<string, string> = {
  "booking.held": "Seats held",
  "booking.claimed": "Booking claimed by the customer",
  "booking.confirmed": "Booking confirmed",
  "booking.released": "Seats released",
  "booking.edited": "Booking edited",
  "booking.refunded": "Booking refunded",
  "booking.note_added": "Internal note added",
  "booking.tickets": "Tickets sent",
  "booking.tickets_resent": "Tickets re-sent",
  "booking.tickets_sms": "Tickets sent by SMS",
  "booking.ticket_downloaded": "Ticket PDF downloaded",
  "booking.checked_in": "Checked in at the door",
  "payment.succeeded": "Payment received",
  "payment.refunded": "Refund issued",
  "payment.paid_out": "Counter refund paid out",
};

export function activityLabel(action: string): string {
  return ACTIVITY_LABEL[action] ?? action.replace(/^[a-z]+\./, "").replace(/_/g, " ");
}

export const ACTIVITY_DOT: Record<string, string> = {
  "booking.confirmed": "bg-emerald-400",
  "payment.succeeded": "bg-stone-100",
  "booking.refunded": "bg-sky-300",
  "payment.refunded": "bg-sky-300",
  "booking.edited": "bg-orange-500",
  "booking.released": "bg-stone-500",
  "booking.held": "bg-stone-500",
  "booking.checked_in": "bg-emerald-400",
};

export const EDIT_REASONS = [
  { value: "customer_request", label: "Customer request" },
  { value: "seat_problem", label: "Seat problem" },
  { value: "showtime_changed", label: "Showtime changed" },
  { value: "staff_error", label: "Staff error" },
] as const;

export const panelClass = "flex min-w-0 flex-col gap-4 border border-white/[0.07] bg-[#151311] p-5";
export const panelTitleClass =
  "font-admin-display text-[22px] font-bold uppercase leading-none tracking-wide text-stone-100";
