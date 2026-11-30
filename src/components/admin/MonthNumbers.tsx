"use client";

import { useState } from "react";
import Tick from "./Tick";
import { formatCents, summarizeMonths, type FiguredBooking } from "@/lib/monthNumbers";

/**
 * NUMBERS — Nehir's month sheet, done for her (Nov 12, 2026).
 *
 * Mirrors the hand-written "SUMMIT OAHU - RESERVATIONS" page she fills in
 * every day: each tour date with its parties per channel ("2 GYG / 3 Direct /
 * GYG Private (2) / Half-day (2)"), that day's take-home, and the running month
 * totals for guests and dollars down the side. Tap a day to see its bookings.
 * Counted by TOUR date, confirmed bookings only (a pending row is a checkout
 * that lost an overbooking race; cancelled rows count as $0).
 *
 * "est." on a booking: when the sheet supplied the take-home, only if its
 * "Take-home note" says estimate; when figured on the server, its own flag.
 *
 * TAKE-HOME = real income net of commission (Nov 12, 2026, second pass). It is
 * worked out on the SERVER (lib/takeHome.ts, called by /api/admin/availability)
 * and arrives on each booking as `money`. The sheet's "Take-home (USD)" column
 * wins when the booking web app sends it; otherwise the same default rules as
 * the sheet ledger apply. This file holds no rates on purpose: it ships to the
 * browser.
 */

const DOT: Record<string, string> = {
  Direct: "bg-palm-600",
  GetYourGuide: "bg-orange-500",
  Viator: "bg-teal-600",
  Headout: "bg-violet-500",
};
const dot = (channel: string) => DOT[channel] || "bg-lava-400";

type Money = { channel: string; short: string; guests: number; cents: number; estimate: boolean; counted: boolean };
type Booking = {
  id?: string;
  name?: string;
  tourType?: string;
  createdAt?: string;
  money?: Money;
};
type Day = { date: string; bookings: Booking[] };

function figured(b: Booking): FiguredBooking | null {
  const m = b.money;
  if (!m) return null;
  return {
    id: b.id,
    name: b.name,
    tourType: b.tourType,
    createdAt: b.createdAt,
    channel: m.channel,
    short: m.short,
    guests: Number(m.guests) || 0,
    cents: Number(m.cents) || 0,
    estimate: !!m.estimate,
    counted: !!m.counted,
  };
}

export default function MonthNumbers({
  days,
  monthName,
  onPrev,
  onNext,
  loading,
  error,
}: {
  days: Day[];
  monthName: string;
  onPrev: () => void;
  onNext: () => void;
  loading?: boolean;
  /** the bookings could not be loaded (sheet unreadable or request failed) */
  error?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);

  const months = summarizeMonths(
    (days || []).map((d) => ({
      date: d.date,
      bookings: (d.bookings || []).map(figured).filter((b): b is FiguredBooking => !!b),
    }))
  );
  // The admin API returns one calendar month at a time.
  const month = error ? undefined : months[0];
  const rows = month?.days || [];
  const channels = month?.channels || [];
  const estimateChannels = month?.estimateChannels || [];

  const dayLabel = (iso: string) =>
    new Date(iso + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl shadow-lg p-6">
        <div className="flex items-center justify-between mb-5">
          <Tick><button onClick={onPrev} aria-label="Previous month" className="p-2 hover:bg-sand-100 rounded-lg">←</button></Tick>
          <h2 className="font-display text-xl font-semibold text-palm-900">{monthName}</h2>
          <Tick><button onClick={onNext} aria-label="Next month" className="p-2 hover:bg-sand-100 rounded-lg">→</button></Tick>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-5">
          <div className="rounded-xl bg-palm-950 text-sand-50 p-4">
            <div className="text-xs uppercase tracking-wider text-sand-300">Guests</div>
            <div className="text-3xl font-bold tabular-nums">{error ? "—" : month?.guests || 0}</div>
          </div>
          <div className="rounded-xl bg-gold-400 text-palm-950 p-4">
            <div className="text-xs uppercase tracking-wider">Take-home</div>
            <div className="text-2xl sm:text-3xl font-bold tabular-nums whitespace-nowrap">{error ? "—" : formatCents(month?.cents || 0)}</div>
          </div>
        </div>

        <table className="w-full text-sm tabular-nums">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wider text-lava-400">
              <th className="py-1 font-semibold">Channel</th>
              <th className="py-1 font-semibold text-right"><span className="sm:hidden">Bkgs</span><span className="hidden sm:inline">Bookings</span></th>
              <th className="py-1 font-semibold text-right">Guests</th>
              <th className="py-1 font-semibold text-right"><span className="sm:hidden">$</span><span className="hidden sm:inline">Take-home</span></th>
            </tr>
          </thead>
          <tbody>
            {(channels.length
              ? channels
              : [
                  { channel: "Direct", short: "Direct" },
                  { channel: "GetYourGuide", short: "GYG" },
                  { channel: "Viator", short: "Viator" },
                  { channel: "Headout", short: "Headout" },
                ].map((c) => ({ ...c, bookings: 0, guests: 0, cents: 0 }))
            ).map((c) => (
              <tr key={c.channel} className="border-t border-sand-200">
                <td className="py-2 text-palm-900 font-medium whitespace-nowrap">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full mr-2 align-middle ${dot(c.channel)}`} />
                  <span className="sm:hidden">{c.short}</span>
                  <span className="hidden sm:inline">{c.channel}</span>
                  {estimateChannels.includes(c.channel) && <span className="ml-1 text-xs text-lava-400">est.</span>}
                </td>
                <td className="py-2 text-right text-lava-500">{c.bookings}</td>
                <td className="py-2 text-right text-palm-900">{c.guests}</td>
                <td className="py-2 text-right text-palm-900 font-semibold">{formatCents(c.cents)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 text-xs text-lava-400 leading-relaxed">
          By tour date, confirmed bookings only. Take-home is after each channel&apos;s commission, and after the
          card fee for website bookings.
        </p>
        {estimateChannels.length > 0 && (
          <p className="mt-2 text-xs text-gold-700 leading-relaxed">
            {estimateChannels.join(" and ")} {estimateChannels.length > 1 ? "have" : "has"} no rate yet, so{" "}
            {estimateChannels.length > 1 ? "those" : "its"} bookings are an estimate (est.).
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-lg p-2 sm:p-6">
        <h3 className="font-display text-lg font-semibold text-palm-900 px-3 sm:px-0 pt-3 sm:pt-0 mb-3">Day by day</h3>
        {error ? (
          <p className="text-sm text-red-700 px-3 pb-4">Couldn&apos;t load bookings — pull to refresh or try again.</p>
        ) : loading && !rows.length ? (
          <p className="text-sm text-lava-400 px-3 pb-4">Loading…</p>
        ) : !rows.length ? (
          <p className="text-sm text-lava-400 px-3 pb-4">No confirmed tours this month yet.</p>
        ) : (
          <ul className="divide-y divide-sand-200">
            {rows.map((r) => {
              const isOpen = open === r.date;
              return (
                <li key={r.date}>
                  <Tick block>
                    <button
                      onClick={() => setOpen(isOpen ? null : r.date)}
                      aria-expanded={isOpen}
                      className="w-full text-left flex items-start justify-between gap-3 px-3 py-3 hover:bg-sand-50 rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="text-palm-900 font-semibold whitespace-nowrap">
                          <span className={`inline-block text-lava-300 mr-1 transition-transform ${isOpen ? "rotate-90" : ""}`}>›</span>
                          {dayLabel(r.date)}
                        </div>
                        <div className="text-sm text-palm-800 mt-0.5">{r.notation}</div>
                      </div>
                      <div className="text-right tabular-nums shrink-0">
                        <div className="text-palm-900 font-semibold whitespace-nowrap">
                          {r.guests} · {formatCents(r.cents)}
                          {r.estimate && <span className="ml-1 text-xs font-normal text-lava-400">est.</span>}
                        </div>
                        <div className="text-xs text-lava-400 mt-0.5 whitespace-nowrap">
                          month {r.runGuests} · {formatCents(r.runCents)}
                        </div>
                      </div>
                    </button>
                  </Tick>
                  {isOpen && (
                    <ul className="mx-3 mb-3 rounded-lg bg-sand-50 divide-y divide-sand-200 text-sm">
                      {r.bookings.map((b, i) => (
                        <li key={b.id || i} className="flex items-center justify-between gap-3 px-3 py-2">
                          <div className="min-w-0">
                            <div className="text-palm-900 font-medium truncate">{b.name || "—"}</div>
                            <div className="text-xs text-lava-500">
                              <span className={`inline-block w-2 h-2 rounded-full mr-1 align-middle ${dot(b.channel)}`} />
                              {b.short}
                              {b.tourType === "private" ? " · Private" : b.tourType === "half-day" ? " · Half-day" : ""}
                            </div>
                          </div>
                          <div className="text-right tabular-nums shrink-0">
                            <div className="text-palm-900 font-semibold whitespace-nowrap">
                              {formatCents(b.cents)}
                              {b.estimate && <span className="ml-1 text-xs font-normal text-lava-400">est.</span>}
                            </div>
                            <div className="text-xs text-lava-400">
                              {b.guests} guest{b.guests === 1 ? "" : "s"}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
