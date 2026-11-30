/**
 * TAKE-HOME — what Summit actually keeps from each booking (Nov 12, 2026).
 *
 * Pure functions, no I/O. Used on the SERVER by /api/admin/availability (behind
 * the admin password) and by the unit tests. Do not import this file from a
 * client component: the rates below would ship in public JavaScript.
 *
 * Two ways a booking gets its take-home:
 *  (a) the booking web app sends a numeric `takeHome` (copied from the sheet's
 *      "Take-home (USD)" column, written by the ledger module): used as-is.
 *  (b) otherwise it is figured here with the SAME default rules as the sheet
 *      ledger (gs/SPEC-ledger.md: channel table, methods, direct rule).
 *
 * Money is integer cents everywhere; rounding is half up (half away from zero),
 * exactly like ledger.gs (keeps/fee are rounded first, then subtracted).
 */

export type Method = "PERCENT_KEPT_BY_CHANNEL" | "TOTAL_IS_NET" | "PER_GUEST";

export type ChannelRule = {
  name: string;
  short: string;
  /** case-insensitive, matched as whole words against the Concierge value */
  matches: string[];
  method: Method;
  /** percent kept by the channel, or dollars per guest; null = not known yet */
  value: number | null;
};

/**
 * FALLBACK DEFAULTS. The source of truth is the "Rates" tab in the Bookings
 * sheet (edited by the owners). These values are only used for bookings that
 * arrive WITHOUT a take-home from the sheet, and must mirror the Rates tab's
 * defaults. If the owners change a rate on the Rates tab, change it here too
 * (or, better, let the booking web app send `takeHome`).
 */
export const TAKE_HOME_DEFAULTS = {
  /** tour dates before this are tests and are ignored */
  ledgerStart: "2026-08-17",
  /** dollars per guest when a channel's rate is unknown (flagged "est.") */
  estimatePerGuest: 110,
  /** Stripe card fee on direct (website) bookings */
  cardFeePercent: 2.9,
  cardFeeFixed: 0.3,
  /** false = direct take-home is simply what the guest paid */
  subtractCardFee: true,
  channels: [
    { name: "GetYourGuide", short: "GYG", matches: ["getyourguide", "gyg"], method: "PERCENT_KEPT_BY_CHANNEL", value: 25 },
    { name: "Viator", short: "Viator", matches: ["viator"], method: "TOTAL_IS_NET", value: null },
    { name: "Headout", short: "Headout", matches: ["headout"], method: "PER_GUEST", value: null },
    { name: "GoWithGuide", short: "GoWithGuide", matches: ["gowithguide"], method: "PERCENT_KEPT_BY_CHANNEL", value: null },
  ] as ChannelRule[],
};

export type TakeHomeRates = typeof TAKE_HOME_DEFAULTS;

/** Either a SheetBooking (bookingId/concierge/"CONFIRMED") or an admin BookingRecord (id/conciergeRef/"confirmed"). */
export type TakeHomeInput = {
  bookingId?: string;
  id?: string;
  date?: string;
  status?: string;
  tourType?: string;
  partySize?: number | string;
  concierge?: string;
  conciergeRef?: string;
  total?: number | string | null;
  takeHome?: number | string | null;
  /** sheet column "Take-home note": "estimate" | "override" | "" — only meaningful with takeHome */
  takeHomeNote?: string | null;
};

export type TakeHomeResult = {
  /** false = not a real booking for the books (test, block, pre-start, bad date, unknown status) */
  real: boolean;
  /** true only for CONFIRMED real bookings — the only ones in any total */
  counted: boolean;
  status: string;
  channel: string;
  short: string;
  guests: number;
  /** integer cents; 0 for cancelled and for anything not real */
  cents: number;
  estimate: boolean;
  source: "sheet" | "rules" | "none";
};

// ---------------------------------------------------------------------------
// Number helpers (exact decimal parsing, no float noise)
// ---------------------------------------------------------------------------

/**
 * "25", "25%", "$1,248.00", 140.4, 156.02 -> integer scaled by 10^places,
 * rounding half up. null when blank or not a number.
 */
export function parseScaled(v: unknown, places: number): number | null {
  if (v === null || v === undefined || typeof v === "boolean") return null;
  let s: string;
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return null;
    s = String(v);
    if (/e/i.test(s)) {
      const scaled = v * Math.pow(10, places);
      return scaled < 0 ? -Math.round(-scaled) : Math.round(scaled);
    }
  } else if (typeof v === "string") {
    s = v.replace(/[\s$,%]/g, "").replace(/^usd/i, "").replace(/usd$/i, "");
  } else return null;
  const m = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(s);
  if (!m || (m[2] === "" && !m[3])) return null;
  const frac = m[3] || "";
  let n = (m[2] === "" ? 0 : parseInt(m[2], 10)) * Math.pow(10, places);
  if (places) n += parseInt((frac + "0".repeat(places)).slice(0, places), 10);
  if (frac.length > places && parseInt(frac.charAt(places), 10) >= 5) n += 1;
  if (m[1] === "-") n = -n;
  return Number.isFinite(n) && Math.abs(n) <= 9e15 ? n : null;
}

export const toCents = (v: unknown): number | null => parseScaled(v, 2);

/** num/den for integers, rounding half away from zero. den > 0. */
export function divRound(num: number, den: number): number {
  if (num < 0) return -divRound(-num, den);
  let q = Math.floor(num / den);
  let r = num - q * den;
  while (r < 0) { q -= 1; r += den; }
  while (r >= den) { q += 1; r -= den; }
  if (2 * r >= den) q += 1;
  return q;
}

/** Accepts a number or numeric string ("1320.46", " 330 "); anything else -> undefined. */
export function parseTakeHomeField(v: unknown): number | undefined {
  if (typeof v === "number") return Number.isFinite(v) ? v : undefined;
  if (typeof v === "string") {
    const t = v.trim();
    if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(t)) return undefined;
    const n = Number(t);
    return Number.isFinite(n) ? n : undefined;
  }
  return undefined;
}

// ---------------------------------------------------------------------------
// Channel detection
// ---------------------------------------------------------------------------

const DIRECT = { name: "Direct", short: "Direct" };

/** Channel rule for a Concierge value, or null for Direct (blank / referral name). */
export function matchChannel(concierge: unknown, rates: TakeHomeRates = TAKE_HOME_DEFAULTS): ChannelRule | null {
  const c = String(concierge ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  if (!c) return null;
  for (const ch of rates.channels) {
    for (const m of ch.matches) {
      if (c === m) return ch;
      let at = c.indexOf(m);
      while (at >= 0) {
        const before = at === 0 ? "" : c.charAt(at - 1);
        const after = c.charAt(at + m.length);
        if (!/[a-z0-9]/.test(before) && !/[a-z0-9]/.test(after)) return ch;
        at = c.indexOf(m, at + 1);
      }
    }
  }
  return null;
}

export function channelOf(concierge: unknown, rates: TakeHomeRates = TAKE_HOME_DEFAULTS): { name: string; short: string } {
  const ch = matchChannel(concierge, rates);
  return ch ? { name: ch.name, short: ch.short } : DIRECT;
}

// ---------------------------------------------------------------------------
// One booking
// ---------------------------------------------------------------------------

const YMD = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Take-home for one booking. `date` overrides the booking's own date (the admin
 * API knows the day a BookingRecord belongs to; BookingRecord has no date).
 */
export function figureTakeHome(
  b: TakeHomeInput,
  date?: string,
  rates: TakeHomeRates = TAKE_HOME_DEFAULTS
): TakeHomeResult {
  const id = String(b.bookingId ?? b.id ?? "").trim();
  const status = String(b.status || "CONFIRMED").trim().toUpperCase();
  const ymd = String(date ?? b.date ?? "").trim();
  const ch = matchChannel(b.concierge ?? b.conciergeRef, rates);
  const guestsRaw = parseScaled(b.partySize, 0);
  const guests = guestsRaw !== null && guestsRaw > 0 ? guestsRaw : 0;
  const base: TakeHomeResult = {
    real: false, counted: false, status,
    channel: ch ? ch.name : DIRECT.name, short: ch ? ch.short : DIRECT.short,
    guests, cents: 0, estimate: false, source: "none",
  };

  if (!id) return base; // blocks
  if (id.toLowerCase().startsWith("cs_test_")) return base; // Stripe test mode
  if (status !== "CONFIRMED" && status !== "CANCELLED" && status !== "PENDING") return base;
  if (!YMD.test(ymd) || ymd < rates.ledgerStart) return base; // unplaceable or pre-start test

  const out: TakeHomeResult = { ...base, real: true, counted: status === "CONFIRMED" };
  if (status === "CANCELLED") return out; // 0, excluded from totals

  // (a) the sheet's own figure wins
  const provided = typeof b.takeHome === "number" && Number.isFinite(b.takeHome) ? toCents(b.takeHome) : null;
  if (provided !== null) {
    const est = String(b.takeHomeNote ?? "").trim().toLowerCase() === "estimate";
    return { ...out, cents: provided, estimate: est, source: "sheet" };
  }

  // (b) the sheet ledger's default rules
  out.source = "rules";
  const total = toCents(b.total);
  const estimate = (): TakeHomeResult => ({
    ...out,
    cents: (toCents(rates.estimatePerGuest) ?? 0) * guests,
    estimate: true,
  });

  if (!ch) {
    if (total === null || total < 0) return estimate();
    if (total === 0) return { ...out, cents: 0 }; // comp / $0 checkout
    if (!rates.subtractCardFee) return { ...out, cents: total };
    const pct = parseScaled(rates.cardFeePercent, 4) ?? 0; // 2.9 -> 29000
    const fixed = toCents(rates.cardFeeFixed) ?? 0;
    const fee = divRound(total * pct, 1000000) + fixed;
    return { ...out, cents: total - fee };
  }
  if (ch.method === "PERCENT_KEPT_BY_CHANNEL") {
    const pct = parseScaled(ch.value, 4);
    if (pct === null || total === null || total <= 0) return estimate();
    return { ...out, cents: total - divRound(total * pct, 1000000) };
  }
  if (ch.method === "TOTAL_IS_NET") {
    if (total !== null && total > 0) return { ...out, cents: total };
    return estimate();
  }
  if (ch.method === "PER_GUEST") {
    if (total !== null && total > 0) return { ...out, cents: total }; // real payout entered
    const per = toCents(ch.value);
    if (per !== null) return { ...out, cents: per * guests };
    return estimate();
  }
  return estimate();
}
