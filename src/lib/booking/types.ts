import type { ImageAsset } from "@/lib/home/types";

/** Shapes of the booking API (`/api/v1`), as the booking route handlers pass them on. */

export type Money = { amount: number; currency: string };

export type SeatZone = "front" | "middle" | "back";

export type NotBookableReason =
  | "cancelled"
  | "started"
  | "sales_paused"
  | "movie_unavailable"
  | "hall_unavailable";

export type BookingShowtime = {
  id: number;
  startsAt: string;
  endsAt: string;
  cinemaDate: string;
  movie: {
    id: number;
    title: string;
    ageRating: string;
    runtimeMinutes: number | null;
    poster: ImageAsset | null;
  };
  theater: {
    id: number;
    name: string;
    address: string;
    district: string;
    city: string;
    latitude: number;
    longitude: number;
  };
  hall: { id: number; name: string };
};

export type SeatMark = {
  rowLabel: string;
  seatNumber: number;
  kind: "wheelchair" | "no_seat";
};

export type HallLayout = {
  hallId: number;
  rowCount: number;
  seatsPerRow: number;
  aisleAfter: number[];
  rows: { label: string; zone: SeatZone }[];
  seatMarks: SeatMark[];
  seatCount: number;
  wheelchairCount: number;
};

export type SeatPage = BookingShowtime & {
  prices: Record<SeatZone, Money>;
  fromPrice: Money;
  seatCapacity: number;
  layout: HallLayout;
  bookable: boolean;
  notBookableReason: NotBookableReason | null;
  maxSeatsPerHold: number;
  holdMinutes: number;
};

export type TakenSeat = {
  label: string;
  state: "held" | "booked";
  heldUntil: string | null;
};

export type SeatSnapshot = {
  showtimeId: number;
  serverTime: string;
  seats: TakenSeat[];
  availableCount: number;
  soldOut: boolean;
};

export type BookingStatus = "held" | "failed" | "abandoned" | "confirmed" | "completed" | "refunded";

export type PaymentStatus = "unpaid" | "processing" | "declined" | "paid" | "refunded";

export type Payment = {
  status: "succeeded" | "declined" | "processing" | "cancelled";
  method: string;
  amount: Money;
  card: { brand: string; last4: string } | null;
  walletType: "apple_pay" | "google_pay" | null;
  createdAt: string;
  completedAt: string | null;
  settlesAt: string | null;
};

export type BookingSeat = {
  label: string;
  rowLabel: string;
  seatNumber: number;
  zone: SeatZone;
  price: Money;
  isWheelchair: boolean;
};

export type SeatLine = {
  zone: SeatZone;
  labels: string[];
  count: number;
  unitPrice: Money;
  amount: Money;
};

export type Booking = {
  reference: string;
  status: BookingStatus;
  channel: "online" | "counter";
  owner: "guest" | "customer" | "staff";
  showtime: BookingShowtime;
  seats: BookingSeat[];
  seatCount: number;
  total: Money;
  holdExpiresAt: string;
  serverTime: string;
  createdAt: string;
  confirmedAt: string | null;
  paymentStatus: PaymentStatus;
  payment: Payment | null;
  ticket: { qrCode: string; admits: number } | null;
  seatLines: SeatLine[];
};

export type PaymentResult = { payment: Payment; booking: Booking };

export type PaymentMethod = "card" | "wallet";

export type PaymentToken =
  | "sim_card_visa"
  | "sim_card_mastercard"
  | "sim_card_meeza"
  | "sim_card_declined"
  | "sim_card_slow"
  | "sim_card_slow_declined"
  | "sim_wallet_apple_pay"
  | "sim_wallet_google_pay"
  | "sim_wallet_cancelled";

/** The two tabs of My bookings, decided by the API from stored times. */
export type MyBookingsTab = "upcoming" | "past";

/** One card of `GET /me/bookings`. */
export type MyBooking = {
  reference: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  channel: "online" | "counter";
  showtime: BookingShowtime;
  seatLabels: string[];
  seatCount: number;
  total: Money;
  payment: Payment | null;
  confirmedAt: string | null;
  refund: { amount: Money; refundedAt: string } | null;
};

export type MyBookingPage = {
  items: MyBooking[];
  nextCursor: string | null;
  total: number;
  tabCounts: Record<MyBookingsTab, number>;
};
