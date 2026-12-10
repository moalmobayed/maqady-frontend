// The admin Bookings API's shapes, as `contracts/openapi.yaml` in maqady-backend defines them.

export type Money = { amount: number; currency: "EGP" };
export type Zone = "front" | "middle" | "back";

export type BookingStatus = "held" | "failed" | "abandoned" | "confirmed" | "completed" | "refunded";
export type BookingPaymentStatus = "unpaid" | "processing" | "declined" | "paid" | "refunded";
export type BookingChannel = "online" | "counter";
export type BookingOwner = "guest" | "customer" | "staff";
export type PaymentMethod = "card" | "wallet" | "cash" | "card_terminal";
export type CounterPaymentMethod = "cash" | "card_terminal";
export type EditReason = "customer_request" | "seat_problem" | "showtime_changed" | "staff_error";

export type StaffRef = { id: number; fullName: string };
export type ImageVariant = { name: "small" | "medium" | "large"; url: string; width: number; height: number };
export type Image = { alt: string | null; variants: ImageVariant[] };

export type BookingShowtime = {
  id: number;
  startsAt: string;
  endsAt: string;
  cinemaDate: string;
  movie: { id: number; title: string; ageRating: string; runtimeMinutes: number | null; poster: Image | null };
  theater: { id: number; name: string; address: string; district: string; city: string };
  hall: { id: number; name: string };
};

export type BookingContact = { name: string | null; email: string | null; phone: string | null };

export type Payment = {
  status: "processing" | "succeeded" | "declined" | "cancelled";
  method: PaymentMethod;
  amount: Money;
  receiptReference: string | null;
  card: { brand: "visa" | "mastercard" | "meeza"; last4: string } | null;
  walletType: "apple_pay" | "google_pay" | null;
  createdAt: string;
  completedAt: string | null;
  settlesAt: string | null;
};

export type BookingListItem = {
  reference: string;
  status: BookingStatus;
  paymentStatus: BookingPaymentStatus;
  channel: BookingChannel;
  owner: BookingOwner;
  contact: BookingContact;
  showtime: BookingShowtime;
  seatLabels: string[];
  seatCount: number;
  total: Money;
  payment: Payment | null;
  createdAt: string;
  confirmedAt: string | null;
  checkedInAt: string | null;
};

export type Page<T> = { items: T[]; nextCursor: string | null; total: number };

export type BookingSummary = {
  cinemaDate: string;
  serverTime: string;
  todayBookings: number;
  collectedToday: Money;
  failedPaymentsToday: number;
  refundedLast7Days: { bookingCount: number; amount: Money };
};

export type BookingSeat = {
  label: string;
  rowLabel: string;
  seatNumber: number;
  zone: Zone;
  price: Money;
  isWheelchair: boolean;
};

export type SeatLine = { zone: Zone; labels: string[]; count: number; unitPrice: Money; amount: Money };

export type AdminPayment = {
  id: number;
  kind: "charge" | "refund";
  purpose: "sale" | "edit_difference" | "cancellation";
  method: PaymentMethod;
  status: "processing" | "succeeded" | "declined" | "cancelled" | "pending";
  amount: Money;
  refundOfPaymentId: number | null;
  refundable: Money;
  receiptReference: string | null;
  card: Payment["card"];
  walletType: Payment["walletType"];
  collectedBy: StaffRef | null;
  paidOutAt: string | null;
  paidOutBy: StaffRef | null;
  createdAt: string;
  completedAt: string | null;
};

export type ActivityEvent = {
  action: string;
  occurredAt: string;
  actorKind: "staff" | "customer" | "system";
  staff: StaffRef | null;
  changedFields: string[];
  metadata: Record<string, unknown>;
};

export type AdminBooking = {
  reference: string;
  status: BookingStatus;
  channel: BookingChannel;
  owner: BookingOwner;
  showtime: BookingShowtime;
  seats: BookingSeat[];
  seatCount: number;
  total: Money;
  holdExpiresAt: string;
  serverTime: string;
  createdAt: string;
  confirmedAt: string | null;
  paymentStatus: BookingPaymentStatus;
  payment: Payment | null;
  seatLines: SeatLine[];
  refund: { amount: Money; refundedAt: string } | null;
  contact: BookingContact | null;
  customer: {
    id: number;
    fullName: string | null;
    email: string | null;
    phone: string | null;
    status: "active" | "blocked";
    anonymised: boolean;
  } | null;
  soldBy: StaffRef | null;
  checkedInAt: string | null;
  checkedInBy: StaffRef | null;
  payments: AdminPayment[];
  refundable: Money;
  actions: { refund: boolean; edit: boolean; resendTickets: boolean };
  activity: ActivityEvent[];
};

export type BookingNote = { id: number; body: string; author: StaffRef; createdAt: string };

export type EditBookingInput = {
  showtimeId?: number;
  seats?: string[];
  contact?: { name?: string | null; email?: string | null; phone?: string | null };
  reason: EditReason;
  notify?: boolean;
  payment?: { method: CounterPaymentMethod; receiptReference?: string | null };
};

export type EditDifference = { direction: "collect" | "refund" | "none"; amount: Money };

export type BookingEditPreview = {
  current: { showtime: BookingShowtime; seats: BookingSeat[]; total: Money };
  proposed: { showtime: BookingShowtime; seats: (BookingSeat & { kept: boolean })[]; total: Money };
  difference: EditDifference;
  refunds: { paymentId: number; method: PaymentMethod; amount: Money }[];
  changedFields: string[];
  unavailableSeats: string[];
};

export type CounterCustomer =
  | { kind: "walk_in" }
  | { kind: "existing"; customerId: number }
  | { kind: "contact"; fullName: string; email: string | null; phone: string | null };

/** The public showtime seat page: the hall's layout and the zone prices. */
export type ShowtimeSeatPage = {
  id: number;
  startsAt: string;
  endsAt: string;
  cinemaDate: string;
  hall: { id: number; name: string };
  prices: Record<Zone, Money>;
  layout: {
    rowCount: number;
    seatsPerRow: number;
    aisleAfter: number[];
    rows: { label: string; zone: Zone }[];
    seatMarks: { rowLabel: string; seatNumber: number; kind: "wheelchair" | "no_seat" }[];
  };
  bookable: boolean;
  notBookableReason: string | null;
  maxSeatsPerHold: number;
};

export type SeatSnapshot = {
  showtimeId: number;
  serverTime: string;
  seats: { label: string; state: "held" | "booked"; heldUntil: string | null }[];
  availableCount: number;
  soldOut: boolean;
};

/** A row of the admin showtime timeline, as much of it as the booking screens read. */
export type DayShowtime = {
  id: number;
  movie: { id: number; title: string };
  hall: { id: number; name: string; format: string };
  startsAt: string;
  endsAt: string;
  startTime: string;
  status: string;
  hasStarted: boolean;
  hasEnded: boolean;
  seatCapacity: number;
  seatsSold: number;
};

export type DayShowtimes = {
  theater: { id: number; name: string };
  cinemaDate: string;
  items: DayShowtime[];
  nextCursor: string | null;
};

export type CustomerHit = { id: number; fullName: string; email: string; phone: string | null };
