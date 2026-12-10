export type AdminShowtimeMoney = {
  amount: number;
  currency: string;
};

export type AdminShowtimeHall = {
  id: number;
  name: string;
  format: string;
};

export type AdminShowtimeItem = {
  id: number;
  movie: {
    id: number;
    title: string;
    status: string;
    runtimeMinutes: number;
    ageRating: string;
  };
  theaterId: number;
  hall: AdminShowtimeHall;
  startsAt: string;
  endsAt: string;
  cleaningEndsAt: string;
  cinemaDate: string;
  startTime: string;
  status: string;
  cancelReason: string | null;
  cancelledAt: string | null;
  prices: {
    front: AdminShowtimeMoney;
    middle: AdminShowtimeMoney;
    back: AdminShowtimeMoney;
  };
  fromPrice: AdminShowtimeMoney;
  seatCapacity: number;
  seatsSold: number;
  soldShare: number;
  hasStarted: boolean;
  hasEnded: boolean;
  movable: boolean;
  cancellable: boolean;
  createdAt: string;
  updatedAt: string;
};

export type AdminShowtimesPage = {
  theater: { id: number; name: string; status: string };
  cinemaDate: string;
  window: { opensAt: string; closesAt: string };
  specialDateLabel: string | null;
  halls: Array<{ id: number; name: string; status: string; seatCount: number }>;
  days: Array<{ cinemaDate: string; showtimeCount: number }>;
  items: AdminShowtimeItem[];
  nextCursor: string | null;
  total: number;
};

export type AdminShowtimesResult =
  | { ok: true; data: AdminShowtimesPage }
  | { ok: false; status: number; message: string };

export type AdminShowtimeCreateConflict = unknown;

export type AdminShowtimeCreateResult = {
  results: Array<{
    cinemaDate: string;
    result: "created" | "skipped" | "conflict";
    showtime: AdminShowtimeItem | null;
    conflicts: AdminShowtimeCreateConflict[];
  }>;
  createdCount: number;
  skippedCount: number;
};

export type AdminShowtimeDetail = AdminShowtimeItem & {
  movie: AdminShowtimeItem["movie"] & {
    poster: {
      alt: string;
      variants: Array<{
        name: string;
        url: string;
        width: number;
        height: number;
      }>;
    } | null;
  };
  theater: { id: number; name: string; status: string };
  bookingCount: number;
  revenue: AdminShowtimeMoney;
  moveOptions: unknown[];
};

export type AdminShowtimeDetailResult =
  | { ok: true; data: AdminShowtimeDetail }
  | { ok: false; status: number; message: string };

export type AdminShowtimeUpdatePayload = {
  prices: {
    front: AdminShowtimeMoney;
    middle: AdminShowtimeMoney;
    back: AdminShowtimeMoney;
  };
};

export type AdminShowtimeAvailability = {
  cinemaDate: string;
  result: string;
  startsAt?: string;
  endsAt?: string;
  cleaningEndsAt?: string;
  window?: { opensAt: string; closesAt: string };
  conflicts: unknown[];
  suggestions: unknown[];
};

export type AdminShowtimeCheckResult = {
  movie: { id: number; title: string; runtimeMinutes: number };
  hall: { id: number; name: string; format: string };
  theaterId: number;
  startTime: string;
  results: AdminShowtimeAvailability[];
};

export type AdminShowtimeCancellationPreview = {
  showtimeId: number;
  cancellable: boolean;
  bookingCount: number;
  seatCount: number;
  refundedOnline: AdminShowtimeMoney;
  owedAtCounter: AdminShowtimeMoney;
  liveHoldCount: number;
  emailCount: number;
  smsCount: number;
};

