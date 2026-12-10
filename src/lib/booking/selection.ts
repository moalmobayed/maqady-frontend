/**
 * What the booking keeps in this tab's sessionStorage, so the seats survive a trip to sign in
 * and back: the seats picked on a showtime's map, and the hold "Continue" made from them. It is
 * a convenience only; the API decides what is held. Storage can be unavailable (private mode),
 * so every access is guarded.
 */
const SEATS_KEY = (showtimeId: number) => `maqady.booking.seats.${showtimeId}`;
const HOLD_KEY = "maqady.booking.hold";

export type StoredHold = { reference: string; showtimeId: number; seats: string[] };

function read(key: string): unknown {
  try {
    const raw = window.sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is a convenience: without it the seats are simply not remembered.
  }
}

function isLabelList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string" && /^[A-Z]\d{1,2}$/.test(item));
}

export function readSelection(showtimeId: number): string[] {
  const value = read(SEATS_KEY(showtimeId));
  return isLabelList(value) ? value : [];
}

export function saveSelection(showtimeId: number, seats: string[]): void {
  write(SEATS_KEY(showtimeId), seats.length > 0 ? seats : null);
}

export function readHold(): StoredHold | null {
  const value = read(HOLD_KEY);
  if (typeof value !== "object" || value === null) return null;
  const record = value as Record<string, unknown>;
  return typeof record.reference === "string" &&
    typeof record.showtimeId === "number" &&
    isLabelList(record.seats)
    ? { reference: record.reference, showtimeId: record.showtimeId, seats: record.seats }
    : null;
}

export function saveHold(hold: StoredHold | null): void {
  write(HOLD_KEY, hold);
}

/** After paying, nothing of this booking needs remembering. */
export function clearBooking(showtimeId: number): void {
  write(SEATS_KEY(showtimeId), null);
  write(HOLD_KEY, null);
}
