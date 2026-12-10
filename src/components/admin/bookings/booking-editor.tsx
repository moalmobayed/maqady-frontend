"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Banknote, Check, CreditCard, Search, UserRound, UserPlus, Users } from "@/components/ui/icons";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useToast } from "@/components/ui/toast-provider";
import { bookingsApi } from "@/lib/admin/bookings/api";
import type {
  AdminBooking,
  CounterCustomer,
  CounterPaymentMethod,
  CustomerHit,
  EditBookingInput,
  EditReason,
} from "@/lib/admin/bookings/types";
import { theatersApi } from "@/lib/admin/theaters/api";
import { ErrorBlock, Field, LoadingBlock, Switch, inputClass } from "../theaters/theater-ui";
import {
  BOOKINGS_KEY,
  EDIT_REASONS,
  bookingKey,
  cinemaDay,
  egp,
  showDateTime,
  sortSeats,
  panelClass,
  panelTitleClass,
  time,
} from "./booking-ui";
import { SeatPicker, seatTotal, useShowtimeSeats } from "./seat-picker";

const pickClass = (on: boolean) =>
  `flex items-center gap-2.5 border px-3.5 text-left text-sm font-semibold transition-colors ${
    on ? "border-orange-500 bg-orange-600/10 text-stone-100" : "border-white/[0.18] text-stone-300 hover:border-white/40"
  }`;

function Header({ back, title, sub }: { back: { href: string; label: string }; title: string; sub: string }) {
  return (
    <div className="flex flex-col gap-2.5">
      <Link
        href={back.href}
        className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-stone-400 hover:text-stone-100"
      >
        <span aria-hidden="true">←</span>
        {back.label}
      </Link>
      <h1 className="font-admin-display text-5xl font-bold uppercase leading-[0.85] tracking-wide text-stone-100 sm:text-6xl">
        {title}
      </h1>
      <span className="text-sm text-stone-400">{sub}</span>
    </div>
  );
}

function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={panelClass}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className={panelTitleClass}>{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function useDayShowtimes(theaterId: number | null, date: string) {
  return useQuery({
    queryKey: ["admin", "booking-day", theaterId, date],
    queryFn: () => bookingsApi.day(theaterId as number, date),
    enabled: theaterId !== null,
  });
}

/** The movies showing that day, in the order of their first showtime. */
function moviesOf(items: { movie: { id: number; title: string }; status: string }[]) {
  return [...new Map(items.filter((item) => item.status !== "cancelled").map((item) => [item.movie.id, item.movie])).values()];
}

/** One theater's showtimes on one cinema date, as pickable buttons; a movie narrows them. */
function ShowtimeChoice({
  theaterId,
  date,
  movieId,
  value,
  currentId,
  onDate,
  onChange,
}: {
  theaterId: number;
  date: string;
  movieId: number | null;
  value: number | null;
  currentId?: number;
  onDate: (date: string) => void;
  onChange: (showtimeId: number) => void;
}) {
  const day = useDayShowtimes(theaterId, date);
  const items = (day.data?.items ?? []).filter((item) => item.status !== "cancelled");
  const shown = items.filter((item) => movieId === null || item.movie.id === movieId);

  return (
    <div className="flex flex-col gap-3">
      <label className="flex w-fit items-center gap-2.5 text-sm text-stone-300">
        Date
        <input
          type="date"
          value={date}
          onChange={(event) => event.target.value && onDate(event.target.value)}
          className="h-10 border border-white/[0.22] bg-[#120f0d] px-2.5 font-mono text-sm text-stone-100 [color-scheme:dark]"
        />
        <span className="text-stone-500">{cinemaDay(date)}</span>
      </label>
      {day.isPending ? (
        <LoadingBlock rows={2} />
      ) : day.isError ? (
        <ErrorBlock message={day.error.message} onRetry={() => void day.refetch()} />
      ) : movieId !== null && shown.length === 0 ? (
        <p className="text-sm text-stone-400">No showtimes of this movie on {cinemaDay(date)}.</p>
      ) : shown.length === 0 ? (
        <p className="text-sm text-stone-400">No showtimes on {cinemaDay(date)}.</p>
      ) : movieId === null ? null : (
        <div role="radiogroup" aria-label="Showtime" className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,190px),1fr))] gap-2">
          {shown.map((item) => {
            const off = item.hasStarted || item.status !== "scheduled";
            const left = item.seatCapacity - item.seatsSold;
            const on = value === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={off}
                onClick={() => onChange(item.id)}
                className={`${pickClass(on)} flex-col !items-start gap-1 py-2.5 disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <span className="font-mono text-base">
                  {time(item.startsAt)}–{time(item.endsAt)}
                </span>
                <span className="text-xs font-normal text-stone-400">
                  {item.hall.name} · {item.hall.format}
                </span>
                <span className={`text-xs font-normal ${item.id === currentId ? "text-amber-200" : "text-stone-500"}`}>
                  {off ? "Started" : item.id === currentId ? "Current showtime" : left > 0 ? `${left} seats left` : "Sold out"}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SummaryAside({
  title,
  rows,
  colA,
  colB,
  children,
}: {
  title: string;
  rows: [string, string, string][];
  colA: string;
  colB: string;
  children: ReactNode;
}) {
  return (
    <aside className={`${panelClass} xl:sticky xl:top-6`}>
      <h2 className={panelTitleClass}>{title}</h2>
      <div className="grid grid-cols-[90px_minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
        <span />
        <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-stone-500">{colA}</span>
        <span className="font-mono text-[11px] font-semibold tracking-[0.06em] text-stone-500">{colB}</span>
        {rows.map(([label, before, after]) => (
          <div key={label} className="contents">
            <span className="text-stone-400">{label}</span>
            <span className="break-words text-stone-500">{before}</span>
            <span className={`break-words ${before !== after ? "text-stone-100" : "text-stone-500"}`}>{after}</span>
          </div>
        ))}
      </div>
      {children}
    </aside>
  );
}

const saveClass =
  "inline-flex h-12 w-full items-center justify-center gap-2 bg-orange-600 px-5 text-[15px] font-bold text-[#0d0b0a] transition hover:bg-orange-500 disabled:cursor-not-allowed disabled:bg-[#2a2420] disabled:text-stone-500";

// --- Edit a booking ----------------------------------------------------------------------------

export function EditBooking({ reference }: { reference: string }) {
  const booking = useQuery({ queryKey: bookingKey(reference), queryFn: () => bookingsApi.get(reference) });
  if (booking.isPending) return <LoadingBlock rows={8} />;
  if (booking.isError) return <ErrorBlock message={booking.error.message} onRetry={() => void booking.refetch()} />;
  if (!booking.data.actions.edit) {
    return (
      <div className="flex flex-col gap-5">
        <Header
          back={{ href: `/admin/bookings/${reference}`, label: reference }}
          title={`Edit ${reference}`}
          sub="This booking can't be edited"
        />
        <p className="border border-white/[0.07] bg-[#151311] p-5 text-sm text-stone-300">
          Only a confirmed booking whose showtime hasn&apos;t started can be edited.
        </p>
      </div>
    );
  }
  return <EditForm booking={booking.data} />;
}

function EditForm({ booking: b }: { booking: AdminBooking }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const current = b.seats.map((seat) => seat.label);
  const initialContact = { name: b.contact?.name ?? "", email: b.contact?.email ?? "", phone: b.contact?.phone ?? "" };
  const [date, setDate] = useState(b.showtime.cinemaDate);
  const [showtimeId, setShowtimeId] = useState(b.showtime.id);
  const [seats, setSeats] = useState<string[]>(current);
  const [contact, setContact] = useState(initialContact);
  const [reason, setReason] = useState<EditReason | null>(null);
  const [reasonError, setReasonError] = useState(false);
  const [notify, setNotify] = useState(true);
  const [method, setMethod] = useState<CounterPaymentMethod>("cash");
  const [receipt, setReceipt] = useState("");

  const sameShowtime = showtimeId === b.showtime.id;
  const seatsChanged = !sameShowtime || [...seats].sort().join() !== [...current].sort().join();
  const contactChanged = JSON.stringify(contact) !== JSON.stringify(initialContact);
  const changed = seatsChanged || contactChanged;

  const input: EditBookingInput = {
    reason: reason ?? "customer_request",
    ...(sameShowtime ? {} : { showtimeId }),
    ...(seatsChanged ? { seats } : {}),
    ...(contactChanged
      ? {
          contact: {
            name: contact.name.trim() || null,
            email: contact.email.trim() || null,
            phone: contact.phone.replace(/\s+/g, "") || null,
          },
        }
      : {}),
    notify,
  };
  const previewInput = { ...input, reason: "customer_request" as const, notify: undefined };
  const preview = useQuery({
    queryKey: ["admin", "edit-preview", b.reference, previewInput],
    queryFn: () => bookingsApi.previewEdit(b.reference, previewInput),
    enabled: changed && seats.length > 0,
    retry: false,
  });
  const difference = preview.data?.difference;
  const collect = difference?.direction === "collect";

  const save = useMutation({
    mutationFn: () =>
      bookingsApi.edit(b.reference, {
        ...input,
        ...(collect ? { payment: { method, receiptReference: receipt.trim() || null } } : {}),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: bookingKey(b.reference) });
      void queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
      showToast({
        title: "Booking updated",
        message: `${b.reference} updated${notify ? ". New tickets sent to the customer." : "."}`,
        variant: "success",
      });
      router.push(`/admin/bookings/${b.reference}`);
    },
    onError: (error) => showToast({ title: "Not saved", message: error.message, variant: "error" }),
  });

  const submit = () => {
    if (!reason) {
      setReasonError(true);
      return;
    }
    save.mutate();
  };

  const proposedShowtime = preview.data?.proposed.showtime;
  const rows: [string, string, string][] = [
    [
      "Showtime",
      showDateTime(b.showtime.startsAt),
      proposedShowtime
        ? showDateTime(proposedShowtime.startsAt)
        : sameShowtime
          ? showDateTime(b.showtime.startsAt)
          : "…",
    ],
    ["Seats", sortSeats(current).join(", "), sortSeats(seats).join(", ") || "—"],
    ["Total", egp(b.total), preview.data ? egp(preview.data.proposed.total) : changed ? "…" : egp(b.total)],
  ];

  const delta = !changed
    ? { value: "No changes yet", note: "Pick another showtime or seats, or change the contact details.", tone: "neutral" }
    : !difference
      ? { value: "…", note: "Working out the price.", tone: "neutral" }
      : difference.direction === "collect"
        ? {
            value: `+ ${egp(difference.amount)}`,
            note: "Take the difference at the box office when you save: cash or card terminal.",
            tone: "collect",
          }
        : difference.direction === "refund"
          ? {
              value: `− ${egp(difference.amount)}`,
              note: "Refunded to the original payment method when you save.",
              tone: "refund",
            }
          : { value: "No price change", note: "Same total. New tickets replace the old ones.", tone: "neutral" };

  return (
    <div className="flex flex-col gap-5 pb-16">
      <Header
        back={{ href: `/admin/bookings/${b.reference}`, label: b.reference }}
        title={`Edit ${b.reference}`}
        sub={`${b.contact?.name ?? b.customer?.fullName ?? "Walk-in guest"} · ${b.showtime.movie.title}`}
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Section title="Showtime">
            <ShowtimeChoice
              theaterId={b.showtime.theater.id}
              date={date}
              movieId={b.showtime.movie.id}
              value={showtimeId}
              currentId={b.showtime.id}
              onDate={setDate}
              onChange={(id) => {
                setShowtimeId(id);
                setSeats(id === b.showtime.id ? current : []);
              }}
            />
          </Section>
          <Section
            title="Seats"
            aside={<span className="text-xs text-stone-400">{seats.length} selected · tap a seat to add or remove it</span>}
          >
            <SeatPicker
              showtimeId={showtimeId}
              selected={seats}
              current={sameShowtime ? current : []}
              onChange={setSeats}
            />
            {preview.data && preview.data.unavailableSeats.length > 0 && (
              <p role="alert" className="text-sm text-rose-300">
                Just taken: {preview.data.unavailableSeats.join(", ")}. Pick other seats.
              </p>
            )}
          </Section>
          <Section title="Customer">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
              {(
                [
                  ["name", "Full name"],
                  ["email", "Email"],
                  ["phone", "Phone"],
                ] as const
              ).map(([key, label]) => (
                <Field key={key} id={`bc-${key}`} label={label}>
                  <input
                    id={`bc-${key}`}
                    value={contact[key]}
                    onChange={(event) => setContact({ ...contact, [key]: event.target.value })}
                    className={`${inputClass} ${key === "name" ? "" : "font-mono"}`}
                  />
                </Field>
              ))}
            </div>
          </Section>
        </div>

        <SummaryAside title="Changes" colA="BEFORE" colB="AFTER" rows={rows}>
          <Delta {...delta} />
          {preview.isError && (
            <p role="alert" className="text-sm text-rose-300">
              {preview.error.message}
            </p>
          )}
          {collect && <CounterPayment method={method} onMethod={setMethod} receipt={receipt} onReceipt={setReceipt} />}
          <div className="flex flex-col gap-2">
            <span className="text-[13px] font-semibold text-stone-200">Reason for the change</span>
            <div className="flex flex-wrap gap-1.5">
              {EDIT_REASONS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={reason === option.value}
                  onClick={() => {
                    setReason(option.value);
                    setReasonError(false);
                  }}
                  className={`h-9 border px-3 text-[13px] font-semibold ${
                    reason === option.value
                      ? "border-stone-100 bg-stone-100 text-[#0d0b0a]"
                      : "border-white/20 text-stone-300 hover:border-white/40"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {reasonError && (
              <span role="alert" className="text-[13px] text-rose-300">
                Pick a reason. It&apos;s saved in the activity log.
              </span>
            )}
          </div>
          <span className="flex items-center gap-2.5 text-sm text-stone-300">
            <Switch checked={notify} label="Notify customer" onChange={setNotify} />
            Email and SMS the customer new tickets
          </span>
          <button
            type="button"
            disabled={!changed || seats.length === 0 || save.isPending || preview.isError || !preview.data}
            onClick={submit}
            className={saveClass}
          >
            <Check aria-hidden="true" className="size-[18px]" />
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
        </SummaryAside>
      </div>
    </div>
  );
}

function Delta({ value, note, tone }: { value: string; note: string; tone: string }) {
  const toneClass =
    tone === "collect"
      ? "border-amber-400/45 bg-amber-400/[0.06] text-amber-200"
      : tone === "refund"
        ? "border-sky-300/45 bg-sky-300/[0.06] text-sky-200"
        : "border-white/[0.14] text-stone-100";
  return (
    <div className={`flex flex-col gap-1 border px-4 py-3 ${toneClass}`}>
      <span className="font-admin-display text-[28px] font-bold leading-none">{value}</span>
      <span className="text-[13px] text-stone-400">{note}</span>
    </div>
  );
}

function CounterPayment({
  method,
  onMethod,
  receipt,
  onReceipt,
}: {
  method: CounterPaymentMethod;
  onMethod: (method: CounterPaymentMethod) => void;
  receipt: string;
  onReceipt: (receipt: string) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold text-stone-200">Payment at the counter</span>
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["cash", "Cash", Banknote],
            ["card_terminal", "Card terminal", CreditCard],
          ] as const
        ).map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            aria-pressed={method === value}
            onClick={() => onMethod(value)}
            className={`${pickClass(method === value)} h-12`}
          >
            <Icon aria-hidden="true" className={`size-[18px] ${method === value ? "text-orange-500" : ""}`} />
            {label}
          </button>
        ))}
      </div>
      {method === "card_terminal" && (
        <input
          aria-label="Receipt or terminal reference"
          placeholder="Receipt / terminal ref (optional)"
          value={receipt}
          onChange={(event) => onReceipt(event.target.value)}
          className={`${inputClass} font-mono`}
        />
      )}
    </div>
  );
}

// --- New booking (box office sale) -----------------------------------------------------------

type CustomerMode = "walk_in" | "existing" | "contact";

export function NewBooking() {
  const summary = useQuery({ queryKey: [...BOOKINGS_KEY, "summary"], queryFn: bookingsApi.summary });
  const theaters = useQuery({ queryKey: ["admin", "theaters"], queryFn: theatersApi.list });
  if (summary.isPending || theaters.isPending) return <LoadingBlock rows={8} />;
  if (summary.isError) return <ErrorBlock message={summary.error.message} onRetry={() => void summary.refetch()} />;
  if (theaters.isError) return <ErrorBlock message={theaters.error.message} onRetry={() => void theaters.refetch()} />;
  const selling = theaters.data
    .filter((theater) => theater.status === "active")
    .map((theater) => ({ id: theater.id, name: theater.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
  return <NewBookingForm today={summary.data.cinemaDate} theaters={selling} />;
}

function NewBookingForm({ today, theaters }: { today: string; theaters: { id: number; name: string }[] }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [theaterId, setTheaterId] = useState<number | null>(theaters[0]?.id ?? null);
  const [date, setDate] = useState(today);
  const [movieId, setMovieId] = useState<number | null>(null);
  const [showtimeId, setShowtimeId] = useState<number | null>(null);
  const [seats, setSeats] = useState<string[]>([]);
  const [mode, setMode] = useState<CustomerMode>("walk_in");
  const [existing, setExisting] = useState<CustomerHit | null>(null);
  const [contact, setContact] = useState({ name: "", email: "", phone: "" });
  const [method, setMethod] = useState<CounterPaymentMethod>("cash");
  const [receipt, setReceipt] = useState("");
  const { layout } = useShowtimeSeats(showtimeId);
  const day = useDayShowtimes(theaterId, date);
  const movies = moviesOf(day.data?.items ?? []);
  const total = seatTotal(layout.data, seats);
  const pickedMovie = movies.find((movie) => movie.id === movieId) ?? null;

  const resetShowtime = () => {
    setShowtimeId(null);
    setSeats([]);
  };

  const customer: CounterCustomer | null =
    mode === "walk_in"
      ? { kind: "walk_in" }
      : mode === "existing"
        ? existing
          ? { kind: "existing", customerId: existing.id }
          : null
        : contact.name.trim()
          ? {
              kind: "contact",
              fullName: contact.name.trim(),
              email: contact.email.trim() || null,
              phone: contact.phone.replace(/\s+/g, "") || null,
            }
          : null;

  const sell = useMutation({
    mutationFn: async () => {
      if (showtimeId === null || customer === null) throw new Error("Pick a showtime, seats and a customer.");
      const hold = await bookingsApi.hold(showtimeId, seats);
      try {
        await bookingsApi.pay(hold.reference, method, receipt.trim() || null, customer);
      } catch (error) {
        await bookingsApi.releaseHold(hold.reference).catch(() => undefined);
        throw error;
      }
      return hold.reference;
    },
    onSuccess: (reference) => {
      void queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
      showToast({ title: "Booking created", message: `${reference} paid. Tickets issued.`, variant: "success" });
      router.push(`/admin/bookings/${reference}`);
    },
    onError: (error) => showToast({ title: "Not booked", message: error.message, variant: "error" }),
  });

  const theaterName = theaters.find((theater) => theater.id === theaterId)?.name ?? "—";
  const rows: [string, string, string][] = [
    ["Movie", "", pickedMovie?.title ?? "—"],
    [
      "Showtime",
      "",
      layout.data ? `${showDateTime(layout.data.startsAt)} · ${layout.data.hall.name}` : "—",
    ],
    ["Seats", "", sortSeats(seats).join(", ") || "—"],
    ["Customer", "", mode === "walk_in" ? "Walk-in guest" : mode === "existing" ? existing?.fullName ?? "—" : contact.name || "—"],
  ];
  const ready = showtimeId !== null && seats.length > 0 && customer !== null;

  return (
    <div className="flex flex-col gap-5 pb-16">
      <Header back={{ href: "/admin/bookings", label: "Bookings" }} title="New booking" sub="Box office sale, paid now" />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <Section title="Theater">
            <div className="flex flex-wrap gap-2">
              {theaters.map((theater) => (
                <button
                  key={theater.id}
                  type="button"
                  aria-pressed={theaterId === theater.id}
                  onClick={() => {
                    setTheaterId(theater.id);
                    setMovieId(null);
                    resetShowtime();
                  }}
                  className={`${pickClass(theaterId === theater.id)} h-11`}
                >
                  {theater.name}
                </button>
              ))}
              {theaters.length === 0 && <p className="text-sm text-stone-400">No theater is selling tickets.</p>}
            </div>
          </Section>
          {theaterId !== null && (
            <Section title="Movie & showtime">
              {movies.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {movies.map((movie) => (
                    <button
                      key={movie.id}
                      type="button"
                      aria-pressed={movieId === movie.id}
                      onClick={() => {
                        setMovieId(movie.id);
                        resetShowtime();
                      }}
                      className={`${pickClass(movieId === movie.id)} h-11`}
                    >
                      {movie.title}
                    </button>
                  ))}
                </div>
              )}
              <ShowtimeChoice
                theaterId={theaterId}
                date={date}
                movieId={movieId}
                value={showtimeId}
                onDate={(next) => {
                  setDate(next);
                  setMovieId(null);
                  resetShowtime();
                }}
                onChange={(id) => {
                  setShowtimeId(id);
                  setSeats([]);
                }}
              />
              {movies.length > 0 && movieId === null && <p className="text-sm text-stone-400">Pick a movie to see its showtimes.</p>}
            </Section>
          )}
          {showtimeId !== null && (
            <Section
              title="Seats"
              aside={<span className="text-xs text-stone-400">{seats.length} selected · tap a seat to add or remove it</span>}
            >
              <SeatPicker showtimeId={showtimeId} selected={seats} onChange={setSeats} />
            </Section>
          )}
          <Section title="Customer">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,180px),1fr))] gap-2">
              {(
                [
                  ["walk_in", "Walk-in guest", Users],
                  ["existing", "Customer account", UserRound],
                  ["contact", "Name & contact", UserPlus],
                ] as const
              ).map(([value, label, Icon]) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={mode === value}
                  onClick={() => setMode(value)}
                  className={`${pickClass(mode === value)} h-12`}
                >
                  <Icon aria-hidden="true" className={`size-[18px] ${mode === value ? "text-orange-500" : ""}`} />
                  {label}
                </button>
              ))}
            </div>
            {mode === "walk_in" && (
              <p className="text-sm text-stone-400">Nobody on file: print the ticket PDF from the booking page.</p>
            )}
            {mode === "existing" && <CustomerSearch value={existing} onChange={setExisting} />}
            {mode === "contact" && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
                {(
                  [
                    ["name", "Full name"],
                    ["email", "Email (optional)"],
                    ["phone", "Phone (optional)"],
                  ] as const
                ).map(([key, label]) => (
                  <Field key={key} id={`nb-${key}`} label={label}>
                    <input
                      id={`nb-${key}`}
                      value={contact[key]}
                      placeholder={key === "phone" ? "+201001234567" : undefined}
                      onChange={(event) => setContact({ ...contact, [key]: event.target.value })}
                      className={`${inputClass} ${key === "name" ? "" : "font-mono"}`}
                    />
                  </Field>
                ))}
              </div>
            )}
          </Section>
        </div>

        <SummaryAside title="Order" colA="" colB={theaterName.toUpperCase()} rows={rows}>
          <Delta
            value={egp({ amount: total, currency: "EGP" })}
            note={seats.length ? `Take ${egp({ amount: total, currency: "EGP" })} now, then the tickets are issued.` : "Pick seats to see the total."}
            tone="neutral"
          />
          <CounterPayment method={method} onMethod={setMethod} receipt={receipt} onReceipt={setReceipt} />
          <button type="button" disabled={!ready || sell.isPending} onClick={() => sell.mutate()} className={saveClass}>
            <Check aria-hidden="true" className="size-[18px]" />
            {sell.isPending ? "Booking…" : `Take payment · ${egp({ amount: total, currency: "EGP" })}`}
          </button>
        </SummaryAside>
      </div>
    </div>
  );
}

function CustomerSearch({ value, onChange }: { value: CustomerHit | null; onChange: (hit: CustomerHit | null) => void }) {
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQ(typed.trim()), 300);
    return () => clearTimeout(timer);
  }, [typed]);
  const hits = useQuery({
    queryKey: ["admin", "customer-search", q],
    queryFn: () => bookingsApi.customers(q),
    enabled: q.length >= 2,
  });

  if (value) {
    return (
      <div className="flex items-center justify-between gap-3 border border-orange-500/60 bg-orange-600/[0.06] px-4 py-3">
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-semibold text-stone-100">{value.fullName}</span>
          <span className="truncate text-xs text-stone-400">
            {value.email}
            {value.phone ? ` · ${value.phone}` : ""}
          </span>
        </span>
        <button type="button" onClick={() => onChange(null)} className="text-sm text-stone-400 hover:text-stone-100">
          Change
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <label className="flex h-11 items-center gap-2.5 border border-white/[0.16] bg-[#120f0d] px-3.5 text-stone-400 focus-within:border-orange-500/70">
        <Search aria-hidden="true" className="size-4" />
        <input
          aria-label="Find a customer"
          placeholder="Name, email or phone"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          className="w-full min-w-0 bg-transparent text-sm text-stone-100 outline-none placeholder:text-stone-500"
        />
      </label>
      {hits.isFetching && <span className="text-xs text-stone-500">Searching…</span>}
      {hits.data?.items.map((hit) => (
        <button
          key={hit.id}
          type="button"
          onClick={() => onChange(hit)}
          className="flex flex-col items-start border border-white/[0.12] px-3.5 py-2.5 text-left hover:border-white/40"
        >
          <span className="text-sm font-semibold text-stone-100">{hit.fullName}</span>
          <span className="text-xs text-stone-400">
            {hit.email}
            {hit.phone ? ` · ${hit.phone}` : ""}
          </span>
        </button>
      ))}
      {hits.data && hits.data.items.length === 0 && <span className="text-sm text-stone-400">No customer matches.</span>}
    </div>
  );
}
