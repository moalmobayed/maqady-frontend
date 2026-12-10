"use client";

import { clock12 } from "@/lib/clock";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarX,
  Check,
  CircleAlert,
  CircleCheckBig,
  CircleX,
  Clock,
  Hash,
  Info,
  LoaderCircle,
  MapPin,
  ScanLine,
  ScanQrCode,
  Search,
  TicketCheck,
  TriangleAlert,
  type LucideIcon,
} from "@/components/ui/icons";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { ErrorBlock, LoadingBlock, PageTitle, primaryButton } from "@/components/admin/theaters/theater-ui";
import { useToast } from "@/components/ui/toast-provider";
import { normalizeReference, scansApi } from "@/lib/admin/scans/api";
import type { GateDay, GateShowtime, ScanInput, ScanResult } from "@/lib/admin/scans/types";
import { beep, QrCamera } from "./qr-camera";

const OK = "#7FE0AE";
const WARN = "#F5C76B";
const BAD = "#FF8A80";
const THEATER_STORAGE_KEY = "maqady.scan.theater";
/** The same QR code read again within this time is the same scan, not a new one. */
const REPEAT_WINDOW_MS = 4000;
/** A refused scan is kept on this screen's Recent scans only (the API stores admissions). */
const LOCAL_LOG_SIZE = 12;

const time = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Cairo",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});
const dayLabel = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC",
  weekday: "short",
  day: "numeric",
  month: "short",
});

function hhmm(iso: string): string {
  return time.format(new Date(iso));
}

function cinemaDay(date: string): string {
  return dayLabel.format(new Date(`${date}T00:00:00Z`)).replace(",", "");
}

function count(value: number): string {
  return new Intl.NumberFormat("en-US").format(value);
}

const seatOrder = new Intl.Collator("en", { numeric: true });

/** Seat labels in seat order: F8, F9, F10. */
function seatList(seats: readonly string[], separator = " "): string {
  return [...seats].sort(seatOrder.compare).join(separator);
}

function people(n: number): string {
  return `${n} ${n === 1 ? "person" : "people"}`;
}

function readStoredTheater(): number | null {
  if (typeof window === "undefined") return null;
  try {
    const value = Number(window.localStorage.getItem(THEATER_STORAGE_KEY));
    return Number.isInteger(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function storeTheater(id: number): void {
  try {
    window.localStorage.setItem(THEATER_STORAGE_KEY, String(id));
  } catch {
    // Remembering the gate is a convenience only.
  }
}

type Tone = "ok" | "warn" | "bad";
const TONE_COLOR: Record<Tone, string> = { ok: OK, warn: WARN, bad: BAD };

/** How the screen shows one scan answer. */
interface ResultView {
  tone: Tone;
  icon: LucideIcon;
  title: string;
  sub: string;
  note?: { text: string; tone: Tone | "info" };
  canAdmit?: boolean;
  switchTo?: GateShowtime;
}

function resultView(result: ScanResult, gate: GateShowtime | null, showtimes: GateShowtime[]): ResultView {
  const booking = result.booking;
  const seats = booking ? seatList(booking.seats, ", ") : "";
  const ticketTime = booking ? `${hhmm(booking.showtime.startsAt)} · ${booking.showtime.hall.name}` : "";
  switch (result.result) {
    case "VALID":
      return {
        tone: "ok",
        icon: CircleCheckBig,
        title: "Valid ticket",
        sub: `Admitted ${people(result.admits ?? booking?.seatCount ?? 0)} · ${seats}`,
      };
    case "CONFIRM_REQUIRED":
      return {
        tone: "ok",
        icon: CircleCheckBig,
        title: "Check the name",
        sub: `${result.admits ?? 0} ${result.admits === 1 ? "seat" : "seats"} to admit · ${seats}`,
        note: {
          text: "A typed code admits nobody on its own. Compare the name and showtime with the guest, then press Admit.",
          tone: "info",
        },
        canAdmit: true,
      };
    case "ALREADY_USED":
      return {
        tone: "warn",
        icon: TriangleAlert,
        title: "Already used",
        sub: `Scanned at ${result.checkedInAt ? hhmm(result.checkedInAt) : "an earlier time"} · ${seats}`,
        note: {
          text: "Every seat on this ticket was already admitted. If the guest says they left and came back, check with a supervisor before letting them in.",
          tone: "warn",
        },
      };
    case "WRONG_SHOWTIME":
      switch (result.reason) {
        case "other_showtime": {
          const target = showtimes.find((showtime) => showtime.id === booking?.showtime.id);
          return {
            tone: "warn",
            icon: Clock,
            title: "Different showtime",
            sub: `Ticket is for ${ticketTime}, not ${gate ? `${clock12(gate.startTime)} · ${gate.hall.name}` : "this one"}`,
            note: {
              text: "Point the guest to the right hall, or switch this gate to their showtime if you're checking that one too.",
              tone: "warn",
            },
            switchTo: target,
          };
        }
        case "other_theater":
          return {
            tone: "warn",
            icon: MapPin,
            title: "Wrong cinema",
            sub: `This ticket is for ${booking?.showtime.theater.name ?? "another cinema"}`,
            note: booking
              ? {
                  text: `${booking.showtime.theater.name} is at ${booking.showtime.theater.address}, ${booking.showtime.theater.district}. The ticket is still valid there, on ${cinemaDay(booking.showtime.cinemaDate)} at ${hhmm(booking.showtime.startsAt)}.`,
                  tone: "warn",
                }
              : undefined,
          };
        case "not_open_yet": {
          const opens = booking ? new Date(new Date(booking.showtime.startsAt).getTime() - 60 * 60_000) : null;
          const sameDay = booking?.showtime.cinemaDate === showtimes[0]?.cinemaDate;
          return {
            tone: "warn",
            icon: sameDay ? Clock : CalendarX,
            title: sameDay ? "Too early" : "Not today",
            sub: booking
              ? `Ticket is for ${cinemaDay(booking.showtime.cinemaDate)} at ${hhmm(booking.showtime.startsAt)} · ${booking.showtime.hall.name}`
              : "",
            note: {
              text: sameDay && opens
                ? `Doors open an hour before the start, at ${time.format(opens)}. Ask the guest to come back then.`
                : "The ticket stays valid for its own date. To change the date, send the guest to the box office.",
              tone: "warn",
            },
          };
        }
        case "ended":
          return {
            tone: "warn",
            icon: CalendarX,
            title: "Showtime ended",
            sub: `Ticket was for ${cinemaDay(booking?.showtime.cinemaDate ?? "")} at ${booking ? hhmm(booking.showtime.startsAt) : ""}`,
            note: { text: "This showtime is over, so the ticket can't be used any more.", tone: "warn" },
          };
        default:
          return {
            tone: "bad",
            icon: CircleX,
            title: "Showtime cancelled",
            sub: `${ticketTime} was cancelled`,
            note: { text: "Don't admit. The guest is refunded automatically; the box office can help them rebook.", tone: "bad" },
          };
      }
    case "NOT_VALID":
      if (result.reason === "not_paid") {
        return {
          tone: "bad",
          icon: LoaderCircle,
          title: "Not paid yet",
          sub: "Payment hasn't gone through",
          note: {
            text: "Don't admit until the booking shows Confirmed. Ask the guest to wait a minute and scan again, or send them to the box office.",
            tone: "bad",
          },
        };
      }
      if (result.reason === "replaced") {
        return {
          tone: "bad",
          icon: CircleX,
          title: "Old ticket",
          sub: "This QR code was replaced",
          note: {
            text: "The booking was changed and a new e-ticket was sent. Ask the guest for the newest ticket, or type the booking code.",
            tone: "bad",
          },
        };
      }
      return {
        tone: "bad",
        icon: CircleX,
        title: "Not valid",
        sub: "Refunded",
        note: { text: "This booking was refunded. These seats are no longer the guest's. Don't admit.", tone: "bad" },
      };
    default:
      return {
        tone: "bad",
        icon: Search,
        title: "Not found",
        sub: "Not a Maqady ticket",
        note: {
          text: "Check the code for typos (0 and O look alike). Another QR code, or a screenshot of a changed ticket, also fails.",
          tone: "bad",
        },
      };
  }
}

/** A refused or confirm-pending scan, kept on this screen only. */
interface LocalEntry {
  key: string;
  at: string;
  reference: string | null;
  title: string;
  detail: string;
  tone: Tone;
}

export function ScanTickets() {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [chosenTheaterId, setTheaterId] = useState<number | null>(null);
  const [gateShowtimeId, setGateShowtimeId] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [result, setResult] = useState<{ value: ScanResult; input: ScanInput } | null>(null);
  const [sound, setSound] = useState(true);
  const [online, setOnline] = useState(true);
  const [local, setLocal] = useState<LocalEntry[]>([]);
  const [isMobile, setIsMobile] = useState(false);
  const lastCode = useRef<{ text: string; at: number } | null>(null);

  const theaters = useQuery({ queryKey: ["admin", "scans", "theaters"], queryFn: scansApi.theaters });

  const [storedTheaterId] = useState(readStoredTheater);
  const theaterId =
    chosenTheaterId ??
    (theaters.data?.length
      ? (theaters.data.find((theater) => theater.id === storedTheaterId) ?? theaters.data[0]).id
      : null);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    const media = window.matchMedia("(max-width: 767px)");
    const fit = () => setIsMobile(media.matches);
    update();
    fit();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    media.addEventListener("change", fit);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
      media.removeEventListener("change", fit);
    };
  }, []);

  const dayKey = ["admin", "scans", "today", theaterId] as const;
  const day = useQuery({
    queryKey: dayKey,
    queryFn: () => scansApi.today(theaterId as number),
    enabled: theaterId !== null,
    refetchInterval: 30_000,
  });

  const showtimes = useMemo(() => day.data?.showtimes ?? [], [day.data]);
  const gate = showtimes.find((showtime) => showtime.id === gateShowtimeId) ?? null;

  const scan = useMutation({
    mutationFn: ({ input, showtimeId }: { input: ScanInput; showtimeId: number | null }) =>
      scansApi.scan(theaterId as number, showtimeId, input),
    onSuccess: (value, { input, showtimeId }) => {
      setResult({ value, input });
      const view = resultView(value, showtimes.find((s) => s.id === showtimeId) ?? null, showtimes);
      if (sound) beep(view.tone === "ok");
      if (value.result === "VALID") {
        showToast({
          title: `Admitted ${value.admits ?? 0}`,
          message: value.booking?.reference ?? "",
          variant: "success",
        });
      } else if (value.result !== "CONFIRM_REQUIRED") {
        setLocal((entries) =>
          [
            {
              key: `${value.scannedAt}-${Math.random()}`,
              at: value.scannedAt,
              reference: value.booking?.reference ?? ("reference" in input ? input.reference : null),
              title: view.title + (value.booking ? ` · ${value.booking.showtime.movie.title}` : ""),
              detail: value.booking
                ? `${hhmm(value.booking.showtime.startsAt)} · ${value.booking.showtime.hall.name} · checked, not admitted`
                : "unknown code",
              tone: view.tone,
            },
            ...entries,
          ].slice(0, LOCAL_LOG_SIZE),
        );
      }
      void queryClient.invalidateQueries({ queryKey: ["admin", "scans", "today"] });
    },
    onError: (error: Error) => {
      if (sound) beep(false);
      showToast({ title: "Scan failed", message: error.message, variant: "error" });
    },
  });

  const send = useCallback(
    (input: ScanInput, showtimeId: number | null = gateShowtimeId) => {
      if (theaterId === null || scan.isPending) return;
      scan.mutate({ input, showtimeId });
    },
    [gateShowtimeId, scan, theaterId],
  );

  const onCameraCode = useCallback(
    (text: string) => {
      if (result || scan.isPending) return;
      const now = Date.now();
      if (lastCode.current && lastCode.current.text === text && now - lastCode.current.at < REPEAT_WINDOW_MS) return;
      lastCode.current = { text, at: now };
      send({ code: text });
    },
    [result, scan.isPending, send],
  );

  const submitTyped = (event: FormEvent) => {
    event.preventDefault();
    const reference = normalizeReference(code);
    if (!reference) return;
    setCode("");
    send({ reference });
  };

  const next = () => {
    setResult(null);
    lastCode.current = null;
  };

  const changeTheater = (id: number) => {
    storeTheater(id);
    setTheaterId(id);
    setGateShowtimeId(null);
    setResult(null);
    setLocal([]);
  };

  const view = result ? resultView(result.value, gate, showtimes) : null;

  if (theaters.isError) {
    return <ErrorBlock message={theaters.error.message} onRetry={() => void theaters.refetch()} />;
  }

  return (
    <div className="flex flex-col gap-5 pb-16">
      <PageTitle
        eyebrow="Operations · entrance check"
        title="Scan tickets"
        aside={
          <span
            className={`flex h-8 items-center gap-2 px-3 text-[13px] font-semibold ${
              online ? "bg-emerald-500/[0.12] text-emerald-300" : "bg-rose-500/[0.12] text-rose-300"
            }`}
          >
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${online ? "animate-pulse bg-emerald-300" : "bg-rose-300"}`}
            />
            {online ? "Online · checks are live" : "Offline · checks will fail"}
          </span>
        }
      />

      <div className="flex flex-wrap gap-2.5">
        <label className="flex flex-[1_1_220px] flex-col gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-stone-400">
          Cinema
          <select
            value={theaterId ?? ""}
            onChange={(event) => changeTheater(Number(event.target.value))}
            disabled={!theaters.data}
            className="h-[46px] cursor-pointer border border-white/25 bg-[#120f0d] px-3 text-[15px] font-semibold normal-case tracking-normal text-stone-100"
          >
            {theaters.data?.map((theater) => (
              <option key={theater.id} value={theater.id}>
                {theater.name}
                {theater.status === "sales_paused" ? " (sales paused)" : ""}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-[2_1_300px] flex-col gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-stone-400">
          Checking tickets for
          <select
            value={gateShowtimeId ?? "all"}
            onChange={(event) => {
              setGateShowtimeId(event.target.value === "all" ? null : Number(event.target.value));
              setResult(null);
            }}
            disabled={!day.data}
            className="h-[46px] cursor-pointer border border-white/25 bg-[#120f0d] px-3 text-[15px] font-semibold normal-case tracking-normal text-stone-100"
          >
            <option value="all">
              Any showtime today{day.data ? ` · ${cinemaDay(day.data.cinemaDate)}` : ""}
            </option>
            {showtimes.map((showtime) => (
              <option key={showtime.id} value={showtime.id}>
                {clock12(showtime.startTime)} · {showtime.hall.name} · {showtime.movie.title}
                {new Date(showtime.endsAt).getTime() < now ? " (ended)" : ""}
              </option>
            ))}
          </select>
        </label>
      </div>

      {day.isError ? (
        <ErrorBlock message={day.error.message} onRetry={() => void day.refetch()} />
      ) : !day.data ? (
        <LoadingBlock rows={3} />
      ) : (
        <>
          <Kpis day={day.data} gate={gate} now={now} />
          {showtimes.length === 0 ? (
            <EmptyDay />
          ) : (
            <div className="flex flex-wrap items-start gap-6">
              <section aria-label="Scanner" className="flex min-w-0 max-w-[560px] flex-[1_1_340px] flex-col gap-3.5">
                <QrCamera
                  paused={result !== null || scan.isPending}
                  frameColor={view ? TONE_COLOR[view.tone] : "#F4EEE8"}
                  hint={
                    scan.isPending
                      ? "Checking…"
                      : result
                        ? "Result ready · tap Scan next"
                        : "Point the camera at the ticket's QR code"
                  }
                  sound={sound}
                  onToggleSound={() => setSound((value) => !value)}
                  onCode={onCameraCode}
                />
                <form onSubmit={submitTyped} className="flex flex-col gap-2">
                  <label
                    htmlFor="scan-code"
                    className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-400"
                  >
                    Or type the booking code
                  </label>
                  <div className="flex gap-2">
                    <span className="flex h-[52px] min-w-0 flex-1 items-center gap-2.5 border border-white/25 bg-[#120f0d] px-3.5 text-stone-400">
                      <Hash aria-hidden="true" className="size-[18px] shrink-0" />
                      <input
                        id="scan-code"
                        value={code}
                        onChange={(event) => setCode(event.target.value)}
                        placeholder="MQ-7Q2K9X"
                        autoComplete="off"
                        autoCapitalize="characters"
                        spellCheck={false}
                        className="min-w-0 flex-1 border-0 bg-transparent font-mono text-[17px] font-semibold uppercase tracking-[0.06em] text-stone-100 outline-none placeholder:text-stone-600"
                      />
                    </span>
                    <button
                      type="submit"
                      disabled={scan.isPending || !normalizeReference(code)}
                      className="h-[52px] bg-orange-600 px-5 text-[15px] font-bold text-[#0d0b0a] hover:bg-orange-500 disabled:opacity-60"
                    >
                      Check
                    </button>
                  </div>
                  <span className="text-xs text-stone-500">
                    The code is under the QR on the e-ticket and in the booking email.
                  </span>
                </form>
              </section>

              <div className="flex min-w-0 flex-[1_1_380px] flex-col gap-5">
                {!isMobile && (
                  <section aria-label="Scan result" aria-live="polite" className="border border-white/[0.12] bg-[#141110]">
                    {result && view ? (
                      <ResultCard
                        result={result.value}
                        view={view}
                        pending={scan.isPending}
                        onAdmit={() => send({ reference: result.value.booking!.reference, confirm: true })}
                        onSwitch={(target) => {
                          setGateShowtimeId(target.id);
                          send(result.input, target.id);
                        }}
                        onNext={next}
                      />
                    ) : (
                      <div className="flex flex-col items-center gap-3 px-6 py-9 text-center">
                        <ScanQrCode aria-hidden="true" className="size-11 text-stone-600" />
                        <span className="font-admin-display text-[28px] font-bold uppercase leading-none text-stone-100">
                          {scan.isPending ? "Checking…" : "Ready to scan"}
                        </span>
                        <span className="max-w-[340px] text-sm leading-relaxed text-stone-400">
                          Hold the ticket&apos;s QR code inside the frame. A valid QR code admits the
                          whole booking at once; a typed code waits for you to press Admit.
                        </span>
                      </div>
                    )}
                  </section>
                )}
                <RecentScans day={day.data} local={local} />
              </div>
            </div>
          )}
        </>
      )}

      {isMobile && result && view && (
        <>
          <div aria-hidden="true" onClick={next} className="fixed inset-0 z-[35] bg-black/60" />
          <section
            role="dialog"
            aria-label="Scan result"
            aria-live="polite"
            className="fixed inset-x-0 bottom-0 z-[36] max-h-[88vh] overflow-auto border-t border-white/[0.14] bg-[#141110]"
          >
            <ResultCard
              result={result.value}
              view={view}
              pending={scan.isPending}
              onAdmit={() => send({ reference: result.value.booking!.reference, confirm: true })}
              onSwitch={(target) => {
                setGateShowtimeId(target.id);
                send(result.input, target.id);
              }}
              onNext={next}
            />
          </section>
        </>
      )}
    </div>
  );
}

function Kpis({ day, gate, now }: { day: GateDay; gate: GateShowtime | null; now: number }) {
  const pool = gate ? [gate] : day.showtimes;
  const sold = pool.reduce((sum, showtime) => sum + showtime.seatsSold, 0);
  const admitted = pool.reduce((sum, showtime) => sum + showtime.seatsAdmitted, 0);
  const nextShow = day.showtimes.find((showtime) => new Date(showtime.startsAt).getTime() >= now);
  const items = [
    {
      label: "Admitted",
      value: count(admitted),
      sub: `of ${count(sold)} tickets sold ${gate ? `for ${clock12(gate.startTime)}` : "today"}`,
      color: OK,
    },
    {
      label: "Still to arrive",
      value: count(Math.max(0, sold - admitted)),
      sub: gate ? gate.movie.title : `across ${day.showtimes.length} showtime${day.showtimes.length === 1 ? "" : "s"}`,
      color: "#F4EEE8",
    },
    {
      label: gate ? "Starts" : "Next showtime",
      value: gate ? gate.startTime : nextShow ? nextShow.startTime : "—",
      sub: gate
        ? `${gate.hall.name} · doors ${hhmm(gate.scanOpensAt)}`
        : nextShow
          ? `${nextShow.hall.name} · ${nextShow.movie.title}`
          : "No more today",
      color: "#F2601E",
    },
  ];
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-px border border-white/[0.09] bg-white/[0.09]">
      {items.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-col gap-1.5 bg-[#0d0b0a] px-4 py-3.5">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-stone-400">{item.label}</span>
          <span className="font-admin-display text-[34px] font-bold leading-none" style={{ color: item.color }}>
            {item.value}
          </span>
          <span className="truncate text-xs text-stone-500">{item.sub}</span>
        </div>
      ))}
    </div>
  );
}

function EmptyDay() {
  return (
    <section className="flex flex-col items-center gap-3 border border-white/[0.09] bg-[#141110] px-6 py-14 text-center">
      <CalendarX aria-hidden="true" className="size-11 text-stone-600" />
      <h2 className="font-admin-display text-[30px] font-bold uppercase leading-none text-stone-100">
        No showtimes today
      </h2>
      <p className="max-w-[380px] text-sm leading-relaxed text-stone-400">
        This cinema has nothing scheduled today, so there are no tickets to check.
      </p>
      <Link href="/admin/showtimes" className={`${primaryButton} mt-2`}>
        Open showtimes
      </Link>
    </section>
  );
}

function ResultCard({
  result,
  view,
  pending,
  onAdmit,
  onSwitch,
  onNext,
}: {
  result: ScanResult;
  view: ResultView;
  pending: boolean;
  onAdmit: () => void;
  onSwitch: (target: GateShowtime) => void;
  onNext: () => void;
}) {
  const { booking } = result;
  const Icon = view.icon;
  const noteStyle =
    view.note?.tone === "bad"
      ? "bg-rose-500/[0.12] text-rose-200"
      : view.note?.tone === "warn"
        ? "bg-amber-400/[0.12] text-amber-200"
        : "bg-white/[0.06] text-stone-300";
  return (
    <>
      <div
        className={`flex items-center gap-3.5 px-5 py-[18px] text-[#0d0b0a] ${view.tone === "ok" ? "" : "maqady-shake"}`}
        style={{ background: TONE_COLOR[view.tone] }}
      >
        <span className="maqady-pop flex size-12 shrink-0 items-center justify-center bg-black/[0.12]">
          <Icon aria-hidden="true" className="size-7" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-admin-display text-[28px] font-bold uppercase leading-[0.95] sm:text-[34px]">
            {view.title}
          </span>
          <span className="text-sm font-semibold">{view.sub}</span>
        </div>
      </div>
      <div className="flex flex-col gap-4 px-5 py-[18px]">
        {booking && (
          <>
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-mono text-[15px] font-semibold tracking-[0.04em] text-stone-100">
                {booking.reference}
              </span>
              <span className="text-[13px] text-stone-400">
                {booking.channel === "counter" ? "Box office sale" : "Online booking"}
              </span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="font-admin-display text-[30px] font-bold uppercase leading-none text-stone-100">
                {booking.showtime.movie.title}
              </span>
              <span className="text-[15px] text-stone-300">
                {cinemaDay(booking.showtime.cinemaDate)} · {hhmm(booking.showtime.startsAt)} ·{" "}
                {booking.showtime.theater.name}, {booking.showtime.hall.name}
              </span>
            </div>
            <dl className="m-0 grid grid-cols-[96px_minmax(0,1fr)] gap-x-3.5 gap-y-2 text-sm">
              <dt className="text-stone-400">Customer</dt>
              <dd className="m-0 text-stone-100">{booking.contactName ?? "Walk-in"}</dd>
              <dt className="text-stone-400">Seats</dt>
              <dd className="m-0 font-mono text-stone-100">{seatList(booking.seats)}</dd>
            </dl>
          </>
        )}
        {view.note && (
          <div className={`flex items-start gap-2.5 px-3.5 py-3 text-sm leading-normal ${noteStyle}`}>
            {view.note.tone === "info" ? (
              <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            ) : (
              <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            )}
            <span>{view.note.text}</span>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {view.canAdmit && booking && (
            <button
              type="button"
              onClick={onAdmit}
              disabled={pending}
              className="flex h-14 flex-[2_1_180px] items-center justify-center gap-2.5 text-[17px] font-bold text-[#0d0b0a] disabled:opacity-60"
              style={{ background: OK }}
            >
              <Check aria-hidden="true" className="size-5" />
              {pending ? "Admitting…" : `Admit ${people(booking.seatCount)}`}
            </button>
          )}
          {view.switchTo && (
            <button
              type="button"
              onClick={() => onSwitch(view.switchTo!)}
              disabled={pending}
              className="flex h-14 flex-[2_1_180px] items-center justify-center gap-2.5 text-[15px] font-bold text-[#0d0b0a] disabled:opacity-60"
              style={{ background: WARN }}
            >
              Switch to {clock12(view.switchTo.startTime)} · {view.switchTo.hall.name}
            </button>
          )}
          <button
            type="button"
            onClick={onNext}
            className="flex h-14 flex-[1_1_140px] items-center justify-center gap-2 border border-white/25 bg-transparent text-[15px] font-bold text-stone-100"
          >
            <ScanLine aria-hidden="true" className="size-[18px]" />
            Scan next
          </button>
        </div>
      </div>
    </>
  );
}

function RecentScans({ day, local }: { day: GateDay; local: LocalEntry[] }) {
  const byId = new Map(day.showtimes.map((showtime) => [showtime.id, showtime]));
  const rows = [
    ...day.recent.map((entry) => {
      const showtime = byId.get(entry.showtimeId);
      const by = entry.scannedBy ? ` · ${shortName(entry.scannedBy.fullName)}` : "";
      return {
        key: `in-${entry.reference}`,
        at: entry.checkedInAt,
        reference: entry.reference,
        title: `Admitted ${entry.seatCount}${showtime ? ` · ${showtime.movie.title}` : ""}`,
        detail: `${showtime ? `${clock12(showtime.startTime)} · ${showtime.hall.name} · ` : ""}${seatList(entry.seats)}${by}`,
        tone: "admit" as const,
      };
    }),
    ...local,
  ]
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
    .slice(0, 12);

  return (
    <section aria-label="Recent scans" className="flex flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-2.5">
        <h2 className="font-admin-display text-[26px] font-bold uppercase leading-none text-stone-100">Recent scans</h2>
        <span className="text-[13px] text-stone-400">This cinema · today</span>
      </div>
      {rows.length === 0 ? (
        <p className="border border-white/[0.09] px-3.5 py-5 text-sm text-stone-400">
          Nobody has been admitted yet today. Admissions show up here as they happen.
        </p>
      ) : (
        <ol className="m-0 list-none border border-white/[0.09] p-0">
          {rows.map((row, index) => {
            const tone = row.tone === "admit" ? "ok" : row.tone;
            const Icon = row.tone === "admit" ? TicketCheck : row.tone === "warn" ? TriangleAlert : CircleX;
            return (
              <li
                key={row.key}
                className={`flex items-center gap-3 px-3.5 py-3 ${index ? "border-t border-white/[0.07]" : ""}`}
              >
                <span
                  className="flex size-[30px] shrink-0 items-center justify-center"
                  style={{ background: `${TONE_COLOR[tone]}24`, color: TONE_COLOR[tone] }}
                >
                  <Icon aria-hidden="true" className="size-[15px]" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                  <span className="truncate text-sm font-semibold text-stone-100">{row.title}</span>
                  <span className="truncate text-xs text-stone-400">
                    {row.reference && <span className="font-mono">{row.reference}</span>}
                    {row.reference ? " · " : ""}
                    {row.detail}
                  </span>
                </div>
                <span className="font-mono text-xs text-stone-500">{hhmm(row.at)}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

/** "Heba Mahmoud" → "Heba M." */
function shortName(fullName: string): string {
  const [first, second] = fullName.trim().split(/\s+/);
  return second ? `${first} ${second[0]}.` : first;
}
