"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { FileDown, Hourglass, Mail, Pencil, Phone, RotateCcw, Send, UserRound } from "@/components/ui/icons";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast-provider";
import { bookingsApi, ticketUrl } from "@/lib/admin/bookings/api";
import type { AdminBooking } from "@/lib/admin/bookings/types";
import { AdminApiError } from "@/lib/admin/theaters/api";
import { ErrorBlock, LoadingBlock, ghostButton, inputClass, primaryButton } from "../theaters/theater-ui";
import {
  ACTIVITY_DOT,
  BOOKINGS_KEY,
  BookingStatusBadge,
  MethodIcon,
  PAYMENT_STATUS_CLASS,
  PAYMENT_STATUS_LABEL,
  activityLabel,
  bookingKey,
  egp,
  paymentLabel,
  panelClass,
  panelTitleClass,
  showDateTime,
  stamp,
  time,
} from "./booking-ui";

const ZONE_LABEL = { front: "Front", middle: "Middle", back: "Back" } as const;

export function BookingDetail({ reference }: { reference: string }) {
  const booking = useQuery({ queryKey: bookingKey(reference), queryFn: () => bookingsApi.get(reference) });

  if (booking.isPending) return <LoadingBlock rows={8} />;
  if (booking.isError) {
    return (
      <div className="flex flex-col gap-4">
        <BackLink />
        <ErrorBlock
          message={
            booking.error instanceof AdminApiError && booking.error.status === 404
              ? `There is no booking ${reference}.`
              : booking.error.message
          }
          onRetry={() => void booking.refetch()}
        />
      </div>
    );
  }
  return <BookingView booking={booking.data} />;
}

function BackLink({ href = "/admin/bookings", label = "Bookings" }: { href?: string; label?: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1.5 self-start text-sm font-semibold text-stone-400 hover:text-stone-100"
    >
      <span aria-hidden="true">←</span>
      {label}
    </Link>
  );
}

function BookingView({ booking: b }: { booking: AdminBooking }) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [refunding, setRefunding] = useState(false);
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: bookingKey(b.reference) });
    void queryClient.invalidateQueries({ queryKey: BOOKINGS_KEY });
  };
  const fail = (title: string) => (error: Error) => showToast({ title, message: error.message, variant: "error" });

  const resend = useMutation({
    mutationFn: () => bookingsApi.resend(b.reference),
    onSuccess: (delivery) => {
      refresh();
      const to = [delivery.channels.includes("email") && b.contact?.email, delivery.channels.includes("sms") && "SMS"]
        .filter(Boolean)
        .join(" and ");
      showToast({ title: "Tickets sent", message: to ? `Sent to ${to}.` : "Tickets sent.", variant: "success" });
    },
    onError: fail("Not sent"),
  });

  const refund = useMutation({
    mutationFn: () => bookingsApi.refund(b.reference),
    onSuccess: () => {
      refresh();
      setRefunding(false);
      showToast({ title: "Refunded", message: `${b.reference} refunded. Seats released.`, variant: "success" });
    },
    onError: fail("Not refunded"),
  });

  const where = `${b.showtime.theater.name} · ${b.showtime.hall.name}`;
  const poster = b.showtime.movie.poster?.variants.find((variant) => variant.name === "small") ?? b.showtime.movie.poster?.variants[0];
  const ticketsReady = b.status === "confirmed" || b.status === "completed";
  const onlyCounterRefunds = b.payments.some(
    (payment) => payment.kind === "charge" && (payment.method === "cash" || payment.method === "card_terminal"),
  );

  return (
    <div className="flex flex-col gap-5 pb-16">
      <div className="flex flex-col gap-3">
        <BackLink />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2.5">
            <h1 className="font-admin-display text-5xl font-bold uppercase leading-[0.85] tracking-wide text-stone-100 sm:text-6xl">
              {b.reference}
            </h1>
            <span className="flex flex-wrap items-center gap-2.5 text-sm text-stone-400">
              <BookingStatusBadge status={b.status} />
              <span className={`font-semibold ${PAYMENT_STATUS_CLASS[b.paymentStatus]}`}>
                {PAYMENT_STATUS_LABEL[b.paymentStatus]}
                {b.payment ? ` · ${paymentLabel(b.payment)}` : ""}
              </span>
              <span>
                Created {stamp(b.createdAt)} · {b.channel === "counter" ? "box office" : "online"}
              </span>
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {b.actions.edit ? (
              <Link href={`/admin/bookings/${b.reference}/edit`} className={`${ghostButton} h-12 px-4 text-sm`}>
                <Pencil aria-hidden="true" className="size-4" />
                Edit booking
              </Link>
            ) : (
              <span
                title="Only a confirmed booking whose showtime hasn't started can be edited."
                className={`${ghostButton} h-12 cursor-not-allowed px-4 text-sm opacity-40`}
              >
                <Pencil aria-hidden="true" className="size-4" />
                Edit booking
              </span>
            )}
            {b.actions.resendTickets && (
              <button
                type="button"
                disabled={resend.isPending}
                onClick={() => resend.mutate()}
                className={`${ghostButton} h-12 px-4 text-sm`}
              >
                <Send aria-hidden="true" className="size-4" />
                {resend.isPending ? "Sending…" : "Resend tickets"}
              </button>
            )}
            {ticketsReady && (
              <a href={ticketUrl(b.reference)} className={`${ghostButton} h-12 px-4 text-sm`}>
                <FileDown aria-hidden="true" className="size-4" />
                Ticket PDF
              </a>
            )}
            {b.actions.refund && (
              <button type="button" onClick={() => setRefunding(true)} className={primaryButton}>
                <RotateCcw aria-hidden="true" className="size-4" />
                Refund
              </button>
            )}
          </div>
        </div>
      </div>

      {b.status === "held" && (
        <div className="flex items-center gap-3 border border-amber-400/40 bg-amber-400/[0.06] px-4 py-3 text-sm text-amber-100">
          <Hourglass aria-hidden="true" className="size-4 shrink-0 animate-pulse text-amber-300" />
          <span>
            Seats are held and not paid yet. They are released automatically at{" "}
            <strong className="font-semibold">{time(b.holdExpiresAt)}</strong>.
          </span>
        </div>
      )}

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <section className={panelClass} aria-label="Showtime and seats">
            <div className="flex items-center gap-4">
              {poster ? (
                <Image
                  src={poster.url}
                  alt=""
                  width={56}
                  height={84}
                  className="h-[84px] w-14 shrink-0 object-cover"
                  unoptimized
                />
              ) : (
                <span aria-hidden="true" className="h-[84px] w-14 shrink-0 bg-white/[0.06]" />
              )}
              <div className="flex min-w-0 flex-col gap-1">
                <span className="font-admin-display truncate text-[26px] font-bold uppercase leading-none text-stone-100">
                  {b.showtime.movie.title}
                </span>
                <span className="text-sm text-stone-400">
                  {where} · {showDateTime(b.showtime.startsAt)}
                </span>
              </div>
            </div>
            <div className="flex flex-col">
              {b.seatLines.map((line) => (
                <div
                  key={line.zone}
                  className="flex items-center justify-between gap-3 border-t border-white/[0.07] py-2.5 text-sm"
                >
                  <span className="text-stone-300">
                    {line.count === 1 ? "Seat" : "Seats"} {line.labels.join(", ")} · {ZONE_LABEL[line.zone]}
                    {line.count > 1 && <span className="text-stone-500"> · {line.count} × {egp(line.unitPrice)}</span>}
                  </span>
                  <span className="font-mono text-stone-100">{egp(line.amount)}</span>
                </div>
              ))}
              <div className="flex items-center justify-between gap-3 border-t border-white/[0.14] pt-3 text-base font-semibold">
                <span className="text-stone-100">Total</span>
                <span className="font-mono text-stone-100">{egp(b.total)}</span>
              </div>
            </div>
          </section>

          <section className={panelClass}>
            <h2 className={panelTitleClass}>Payment</h2>
            <dl className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,200px),1fr))] gap-x-6 gap-y-4">
              <Fact label="Method">
                <span className="flex items-center gap-1.5">
                  {b.payment && <MethodIcon method={b.payment.method} className="size-4" />}
                  {paymentLabel(b.payment)}
                </span>
              </Fact>
              <Fact label="Status">
                <span className={PAYMENT_STATUS_CLASS[b.paymentStatus]}>{PAYMENT_STATUS_LABEL[b.paymentStatus]}</span>
              </Fact>
              <Fact label="Amount">{egp(b.total)}</Fact>
              {b.payment?.receiptReference && (
                <Fact label="Receipt / terminal ref" mono>
                  {b.payment.receiptReference}
                </Fact>
              )}
              {b.soldBy && <Fact label="Sold by">{b.soldBy.fullName}</Fact>}
              {b.refund && (
                <Fact label="Refunded">
                  {egp(b.refund.amount)} · {stamp(b.refund.refundedAt)}
                </Fact>
              )}
              <Fact label="Checked in">
                {b.checkedInAt ? `${stamp(b.checkedInAt)}${b.checkedInBy ? ` · ${b.checkedInBy.fullName}` : ""}` : "Not yet"}
              </Fact>
            </dl>
            {b.payments.length > 1 && (
              <ul className="flex flex-col border-t border-white/[0.07] pt-3 text-[13px]">
                {b.payments.map((payment) => (
                  <li key={payment.id} className="flex flex-wrap items-center justify-between gap-2 py-1.5 text-stone-300">
                    <span className="flex items-center gap-1.5">
                      <MethodIcon method={payment.method} />
                      {payment.kind === "refund" ? "Refund" : payment.purpose === "edit_difference" ? "Edit difference" : "Sale"}
                      {" · "}
                      {paymentLabel(payment)}
                      {payment.status === "pending" && <span className="text-amber-200"> · to pay out at the counter</span>}
                    </span>
                    <span className="font-mono">
                      {payment.kind === "refund" ? "− " : ""}
                      {egp(payment.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={panelClass}>
            <h2 className={panelTitleClass}>Activity</h2>
            {b.activity.length === 0 ? (
              <p className="text-sm text-stone-400">Nothing recorded yet.</p>
            ) : (
              <ol className="flex flex-col">
                {b.activity.map((event, index) => (
                  <li key={index} className="flex items-start gap-3 border-t border-white/[0.07] py-2.5 first:border-t-0">
                    <span
                      aria-hidden="true"
                      className={`mt-1.5 size-2 shrink-0 rounded-full ${ACTIVITY_DOT[event.action] ?? "bg-stone-400"}`}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="text-sm text-stone-100">
                        {activityLabel(event.action)}
                        {event.changedFields.length > 0 && (
                          <span className="text-stone-400"> · {event.changedFields.join(", ")}</span>
                        )}
                      </span>
                      <span className="text-xs text-stone-500">
                        {event.staff?.fullName ?? (event.actorKind === "customer" ? "Customer" : "System")}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-stone-500">{stamp(event.occurredAt)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          <CustomerPanel booking={b} />
          <NotesPanel reference={b.reference} />
        </div>
      </div>

      <Modal
        open={refunding}
        onClose={() => setRefunding(false)}
        title="Refund booking"
        description={
          onlyCounterRefunds
            ? "The full amount is refunded. Box office payments are paid back at the counter; card and wallet payments go back through the payment provider. Seats are released at once."
            : "The full amount goes back to the original payment method through the payment provider and usually arrives in 5–10 days. Seats are released at once."
        }
        size="sm"
        variant="admin"
      >
        <div className="mt-2 flex flex-wrap gap-2.5">
          <button type="button" disabled={refund.isPending} onClick={() => refund.mutate()} className={primaryButton}>
            {refund.isPending ? "Refunding…" : `Refund ${egp(b.refundable)}`}
          </button>
          <button
            type="button"
            onClick={() => setRefunding(false)}
            className="h-12 px-3 text-[15px] text-stone-400 hover:text-stone-100"
          >
            Back
          </button>
        </div>
      </Modal>
    </div>
  );
}

function Fact({ label, mono, children }: { label: string; mono?: boolean; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <dt className="text-xs font-semibold uppercase tracking-[0.12em] text-stone-500">{label}</dt>
      <dd className={`text-[15px] text-stone-100 ${mono ? "font-mono text-sm" : ""}`}>{children}</dd>
    </div>
  );
}

function CustomerPanel({ booking: b }: { booking: AdminBooking }) {
  const name = b.customer?.fullName ?? b.contact?.name ?? "Walk-in guest";
  const email = b.contact?.email ?? b.customer?.email ?? null;
  const phone = b.contact?.phone ?? b.customer?.phone ?? null;
  const meta = b.customer
    ? b.customer.anonymised
      ? "Deleted account"
      : `Customer account${b.customer.status === "blocked" ? " · blocked" : ""}`
    : b.owner === "staff"
      ? "Box office sale, no account"
      : "Guest checkout, no account";
  const initials = name
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <section className={panelClass} aria-label="Customer">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-sm font-semibold text-stone-200">
          {initials || <UserRound aria-hidden="true" className="size-5" />}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-base font-semibold text-stone-100">{name}</span>
          <span className="text-xs text-stone-500">{meta}</span>
        </div>
      </div>
      <div className="flex flex-col gap-2 text-sm">
        {email ? (
          <a href={`mailto:${email}`} className="flex items-center gap-2 text-orange-400 hover:text-orange-300">
            <Mail aria-hidden="true" className="size-4" />
            {email}
          </a>
        ) : (
          <span className="flex items-center gap-2 text-stone-500">
            <Mail aria-hidden="true" className="size-4" />
            No email
          </span>
        )}
        {phone ? (
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-orange-400 hover:text-orange-300">
            <Phone aria-hidden="true" className="size-4" />
            {phone}
          </a>
        ) : (
          <span className="flex items-center gap-2 text-stone-500">
            <Phone aria-hidden="true" className="size-4" />
            No phone
          </span>
        )}
        {b.customer && !b.customer.anonymised && (
          <Link href="/admin/customers" className="flex items-center gap-2 text-orange-400 hover:text-orange-300">
            <UserRound aria-hidden="true" className="size-4" />
            Open customers
          </Link>
        )}
      </div>
    </section>
  );
}

function NotesPanel({ reference }: { reference: string }) {
  const queryClient = useQueryClient();
  const showToast = useToast();
  const [draft, setDraft] = useState("");
  const key = [...bookingKey(reference), "notes"];
  const notes = useQuery({ queryKey: key, queryFn: () => bookingsApi.notes(reference) });
  const add = useMutation({
    mutationFn: (body: string) => bookingsApi.addNote(reference, body),
    onSuccess: () => {
      setDraft("");
      void queryClient.invalidateQueries({ queryKey: key });
      void queryClient.invalidateQueries({ queryKey: bookingKey(reference) });
    },
    onError: (error) => showToast({ title: "Not added", message: error.message, variant: "error" }),
  });
  const submit = () => {
    if (draft.trim()) add.mutate(draft.trim());
  };

  return (
    <section className={panelClass}>
      <h2 className={panelTitleClass}>Internal notes</h2>
      {notes.isPending ? (
        <LoadingBlock rows={1} />
      ) : notes.isError ? (
        <p className="text-sm text-rose-300">{notes.error.message}</p>
      ) : notes.data.items.length === 0 ? (
        <p className="text-sm text-stone-400">No notes yet. Staff see them; customers never do.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {notes.data.items.map((note) => (
            <li key={note.id} className="flex flex-col gap-1 border-l-2 border-amber-400/60 bg-white/[0.03] px-3 py-2.5">
              <span className="whitespace-pre-line text-sm text-stone-100">{note.body}</span>
              <span className="text-xs text-stone-500">
                {note.author.fullName} · {stamp(note.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <input
          aria-label="Add a note"
          value={draft}
          maxLength={1000}
          placeholder="Add a note for staff"
          onChange={(event) => setDraft(event.target.value)}
          className={inputClass}
        />
        <button type="submit" disabled={!draft.trim() || add.isPending} className={`${ghostButton} h-[46px] px-4`}>
          {add.isPending ? "Adding…" : "Add"}
        </button>
      </form>
    </section>
  );
}
