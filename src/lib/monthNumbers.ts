/**
 * MONTH NUMBERS — groups already-figured bookings into Nehir's month page
 * (Nov 12, 2026). Pure, no I/O, and holds NO rates, so it is safe to use in the
 * browser: every booking arrives with its take-home already worked out on the
 * server (see takeHome.ts and /api/admin/availability).
 *
 * By TOUR date. Only `counted` bookings (CONFIRMED, real, on/after the ledger
 * start) go into any figure. Running totals restart every calendar month.
 */

export type FiguredBooking = {
  id?: string;
  name?: string;
  tourType?: string;
  createdAt?: string;
  channel: string; // "GetYourGuide" | "Viator" | "Headout" | "Direct" | other channel names
  short: string; // "GYG" | "Viator" | "Headout" | "Direct" | ...
  guests: number;
  cents: number;
  estimate: boolean;
  counted: boolean;
};

export type DayLine = {
  date: string;
  /** "2 GYG / 3 Direct / GYG Private (2) / Half-day (2)" */
  notation: string;
  guests: number;
  cents: number;
  runGuests: number;
  runCents: number;
  estimate: boolean;
  bookings: FiguredBooking[];
};

export type ChannelLine = { channel: string; short: string; bookings: number; guests: number; cents: number };

export type MonthSummary = {
  month: string; // YYYY-MM
  guests: number;
  cents: number;
  bookings: number;
  channels: ChannelLine[];
  /** channels (full names) with at least one estimated booking this month */
  estimateChannels: string[];
  days: DayLine[];
};

/** Always listed in the month header, in this order; other channels follow when present. */
export const MAIN_CHANNELS: { channel: string; short: string }[] = [
  { channel: "Direct", short: "Direct" },
  { channel: "GetYourGuide", short: "GYG" },
  { channel: "Viator", short: "Viator" },
  { channel: "Headout", short: "Headout" },
];

/** 123456 -> "$1,234.56"; -500 -> "-$5.00" */
export function formatCents(cents: number): string {
  const neg = cents < 0;
  const a = Math.abs(Math.round(cents));
  const dollars = String(Math.floor(a / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return (neg ? "-$" : "$") + dollars + "." + String(a % 100).padStart(2, "0");
}

/** One booking as Nehir writes it: "3 GYG", "GYG Private (2)", "Half-day (2)". */
export function token(b: FiguredBooking): string {
  const tt = String(b.tourType || "").trim().toLowerCase().replace(/\s+/g, "-");
  if (tt === "private") return `${b.short} Private (${b.guests})`;
  if (tt === "half-day") return `Half-day (${b.guests})`;
  return `${b.guests} ${b.short}`;
}

function bookedKey(b: FiguredBooking): number {
  const t = Date.parse(String(b.createdAt || ""));
  return Number.isFinite(t) ? t : Number.MAX_SAFE_INTEGER;
}

/** Same order as the sheet ledger: booked-on time, then booking ID. */
function byBooked(a: FiguredBooking, b: FiguredBooking): number {
  const x = bookedKey(a), y = bookedKey(b);
  if (x !== y) return x - y;
  const ai = String(a.id || ""), bi = String(b.id || "");
  return ai < bi ? -1 : ai > bi ? 1 : 0;
}

export function summarizeMonths(days: { date: string; bookings: FiguredBooking[] }[]): MonthSummary[] {
  // merge any repeated dates, keep only counted bookings
  const byDate = new Map<string, FiguredBooking[]>();
  for (const d of days) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ""))) continue;
    const live = (d.bookings || []).filter((b) => b && b.counted);
    if (!live.length) continue;
    byDate.set(d.date, [...(byDate.get(d.date) || []), ...live]);
  }

  const months: MonthSummary[] = [];
  let cur: MonthSummary | null = null;
  const chan = new Map<string, ChannelLine>();
  const est = new Set<string>();

  const close = () => {
    if (!cur) return;
    const extra = Array.from(chan.values())
      .filter((c) => !MAIN_CHANNELS.some((m) => m.channel === c.channel))
      .sort((a, b) => a.channel.localeCompare(b.channel));
    cur.channels = [
      ...MAIN_CHANNELS.map((m) => chan.get(m.channel) || { ...m, bookings: 0, guests: 0, cents: 0 }),
      ...extra,
    ];
    cur.estimateChannels = Array.from(est).sort();
    months.push(cur);
  };

  for (const date of Array.from(byDate.keys()).sort()) {
    const ym = date.slice(0, 7);
    if (!cur || cur.month !== ym) {
      close();
      cur = { month: ym, guests: 0, cents: 0, bookings: 0, channels: [], estimateChannels: [], days: [] };
      chan.clear();
      est.clear();
    }
    const list = [...byDate.get(date)!].sort(byBooked);
    let guests = 0, cents = 0, estimate = false;
    for (const b of list) {
      guests += b.guests;
      cents += b.cents;
      const c = chan.get(b.channel) || { channel: b.channel, short: b.short, bookings: 0, guests: 0, cents: 0 };
      c.bookings += 1;
      c.guests += b.guests;
      c.cents += b.cents;
      chan.set(b.channel, c);
      if (b.estimate) { estimate = true; est.add(b.channel); }
    }
    cur.guests += guests;
    cur.cents += cents;
    cur.bookings += list.length;
    cur.days.push({
      date,
      notation: list.map(token).join(" / "),
      guests,
      cents,
      runGuests: cur.guests,
      runCents: cur.cents,
      estimate,
      bookings: list,
    });
  }
  close();
  return months;
}
