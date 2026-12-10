/** The Scan tickets API (`/admin/scans`), as the backend contract defines it. */

export type TheaterStatus = "draft" | "active" | "sales_paused";

export interface GateTheater {
  id: number;
  name: string;
  status: TheaterStatus;
}

export interface NamedRef {
  id: number;
  name: string;
}

export interface ScanShowtime {
  id: number;
  startsAt: string;
  endsAt: string;
  cinemaDate: string;
  movie: { id: number; title: string; runtimeMinutes: number | null };
  theater: { id: number; name: string; address: string; district: string; city: string };
  hall: NamedRef;
}

export interface GateShowtime extends ScanShowtime {
  startTime: string;
  scanOpensAt: string;
  seatsSold: number;
  seatsAdmitted: number;
}

export interface GateCheckIn {
  reference: string;
  checkedInAt: string;
  seats: string[];
  seatCount: number;
  contactName: string | null;
  showtimeId: number;
  scannedBy: { id: number; fullName: string } | null;
}

export interface GateDay {
  theater: NamedRef;
  cinemaDate: string;
  showtimes: GateShowtime[];
  recent: GateCheckIn[];
}

export type ScanResultCode =
  | "VALID"
  | "ALREADY_USED"
  | "WRONG_SHOWTIME"
  | "NOT_VALID"
  | "NOT_FOUND"
  | "CONFIRM_REQUIRED";

export type ScanReason =
  | "other_theater"
  | "other_showtime"
  | "cancelled"
  | "not_open_yet"
  | "ended"
  | "not_paid"
  | "refunded"
  | "replaced";

export interface ScannedBooking {
  reference: string;
  status: string;
  channel: "online" | "counter";
  seats: string[];
  seatCount: number;
  contactName: string | null;
  showtime: ScanShowtime;
}

export interface ScanResult {
  result: ScanResultCode;
  reason: ScanReason | null;
  admits: number | null;
  checkedInAt: string | null;
  scannedAt: string;
  booking: ScannedBooking | null;
}

/** What the scanner sends: the QR text, or a typed reference (admitted only with `confirm`). */
export type ScanInput =
  | { code: string }
  | { reference: string; confirm?: boolean };
