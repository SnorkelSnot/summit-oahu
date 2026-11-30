/**
 * BOOKING CUTOFF POLICY
 * ---------------------
 * Online booking for a tour date closes at 05:00 HST ON THE MORNING OF THAT
 * DATE, for every tour type, on empty and running days alike. This was the
 * owner's decision on Nov 12, 2026: 5:00 AM on every channel.
 *
 * The wake-up risk (a booking landing overnight on a day with nothing else
 * booked, while we are asleep) is covered by the overnight Telegram alarm in
 * Summit Channel Sync (alarm.gs), which also covers the OTAs. IF THAT ALARM IS
 * EVER REMOVED, AN EARLIER EMPTY-DAY RULE MUST COME BACK here in the same change.
 *
 * This is deliberately stateless: derived from the clock on every request, so
 * there is no scheduled job that can silently fail to fire and leave a day open.
 * Honolulu time is computed with explicit UTC-10 arithmetic (Hawaii has no DST),
 * never the server's time zone. A malformed date fails CLOSED.
 *
 * `cutoffPassed` is a PURE FLAG (see availability.ts): it never fakes seat counts.
 * It is enforced in the availability calculation, the calendar ("cutoff" state)
 * and /api/create-checkout. The Stripe webhook passes ignoreCutoff for a guest
 * who was already in checkout.
 *
 * It does not reject the guest; it routes them to the phone. Trey can still take
 * a late booking by hand when he is awake and wants it.
 */

import type { TourType } from "./tours";

// ===== THE CONSTANTS ========================================================
/** THE RULE: online booking closes at this Honolulu clock time on the tour date. */
export const ONLINE_CUTOFF = "05:00";

/**
 * Tour start, Honolulu wall clock "HH:MM". The single source for start times
 * (tours.ts derives HALF_DAY_PICKUP from it). The cutoff does NOT depend on it.
 */
export const TOUR_START: Record<TourType, string> = {
  "small-group": "06:30", // hotel pickups begin 06:15
  "half-day": "07:45",
  private: "08:00",
};
// ============================================================================

// Hawaii does not observe daylight saving. HST is always UTC-10, year round.
const HST_UTC_OFFSET_HOURS = -10;

/** "07:45" -> "7:45am" */
export function clockLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")}${h < 12 ? "am" : "pm"}`;
}

/** Epoch ms of a Honolulu local wall-clock time on a YYYY-MM-DD date; NaN if malformed. */
export function honoluluUtcMs(dateStr: string, hour: number, minute: number): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr ?? ""));
  if (!m) return NaN;
  const y = +m[1], mo = +m[2], d = +m[3];
  const probe = new Date(Date.UTC(y, mo - 1, d));
  if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== mo - 1 || probe.getUTCDate() !== d) return NaN;
  // Local 05:00 HST is 15:00 UTC on the same calendar day; no timezone library needed.
  return Date.UTC(y, mo - 1, d, hour - HST_UTC_OFFSET_HOURS, minute, 0, 0);
}

/** Epoch ms at which this date stops being bookable online (same for every tour); NaN if unknown. */
export function bookingCutoffUtcMs(dateStr: string, tourType?: TourType): number {
  if (tourType !== undefined && !(tourType in TOUR_START)) return NaN;
  const [h, m] = ONLINE_CUTOFF.split(":").map(Number);
  return honoluluUtcMs(dateStr, h, m);
}

/**
 * True when online booking has closed for this date. Malformed date or unknown
 * tour → true (fail closed: the guest is sent to the phone, never sold a seat
 * the rule can't vouch for).
 */
export function isPastBookingCutoff(dateStr: string, tourType?: TourType, nowMs: number = Date.now()): boolean {
  const cutoff = bookingCutoffUtcMs(dateStr, tourType);
  if (Number.isNaN(cutoff)) return true;
  return nowMs >= cutoff;
}

/** Guest-facing explanation. Deliberately an invitation to call, not a refusal. */
export const CUTOFF_MESSAGE =
  "Online booking closes at 5:00am on the morning of the tour. Call or text 808.203.4103 and we'll do our best to get you on.";
