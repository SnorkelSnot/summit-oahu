"use client";

import { useState, useEffect, useCallback } from "react";
import PhoneActions from "@/components/admin/PhoneActions";
import { haptic } from "@/lib/haptics";
import MonthNumbers from "@/components/admin/MonthNumbers";
import Tick from "@/components/admin/Tick";

type DayData = {
  date: string;
  privateBooked: boolean;
  vanSeatsTaken: number;
  vanSeatsTotal: number;
  halfDaySeatsTaken?: number;
  halfDaySeatsTotal?: number;
  mercedesBooked?: boolean;
  blocked: boolean;
  blocks?: ("ALL" | "van" | "mercedes")[];
  bookings: any[];
};

export default function AdminPage() {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [days, setDays] = useState<DayData[]>([]);
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  // true until we've asked the server whether this phone is still signed in
  const [checking, setChecking] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  // Calendar (seats, blocks, guests) or Numbers (Nehir's month sheet) — Nov 12, 2026
  const [view, setView] = useState<"calendar" | "numbers">("calendar");
  // true when the last fetch failed or the server could not read the sheet
  const [loadError, setLoadError] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  // the switch the user just flipped, shown in its new position while it saves
  const [pendingBlock, setPendingBlock] = useState<{ key: string; on: boolean } | null>(null);
  const [blockBusy, setBlockBusy] = useState(false);
  const [blockMsg, setBlockMsg] = useState("");

  const monthName = new Date(
    currentMonth.year,
    currentMonth.month
  ).toLocaleString("default", { month: "long", year: "numeric" });

  const fetchDays = useCallback(async () => {
    try {
      // Counts come from the password-protected admin endpoint; the public
      // /api/availability only says available/unavailable (Oct 28, 2026).
      const res = await fetch(
        `/api/admin/availability?year=${currentMonth.year}&month=${currentMonth.month}`,
        { headers: { "x-admin-password": password }, cache: "no-store" }
      );
      if (res.status === 401) {
        setAuthenticated(false);
        setAuthError("Incorrect password");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setLoadError(!res.ok || !Array.isArray(data.days) || data.days.some((d: any) => d?.sheetsError));
      setDays(data.days || []);
      // Keep the open day panel in step with fresh data (e.g. after a block).
      setSelectedDay((prev) =>
        prev ? (data.days || []).find((d: DayData) => d.date === prev.date) || prev : prev
      );
    } catch {
      setLoadError(true);
      setDays([]);
    }
  }, [currentMonth, password]);

  // Block / unblock for real (Oct 28, 2026). Writes a MANUAL_BLOCK row to the
  // Bookings sheet, or marks matching rows UNBLOCKED — exactly what used to be
  // done by hand — so the website and Channel Sync honour it immediately.
  async function changeBlock(date: string, vehicle: "ALL" | "van" | "mercedes", block: boolean) {
    setBlockBusy(true);
    setBlockMsg("");
    try {
      const res = await fetch("/api/admin/block", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-password": password },
        body: JSON.stringify({ date, vehicle, block }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      const what = vehicle === "ALL" ? "Whole day" : vehicle === "van" ? "Van" : "Mercedes";
      setBlockMsg(`${what} ${block ? "blocked" : "unblocked"} ✓`);
      haptic("success");
      await fetchDays();
    } catch (e: any) {
      setBlockMsg(`Didn't save: ${e.message}`);
      haptic("error");
    } finally {
      setBlockBusy(false);
      setPendingBlock(null);
    }
  }

  useEffect(() => {
    if (authenticated) fetchDays();
  }, [fetchDays, authenticated]);

  // Still signed in from last time? (30-day pass, Nov 10, 2026)
  useEffect(() => {
    fetch("/api/admin/session", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => { if (d?.signedIn) setAuthenticated(true); })
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  // Coming back to the app (or the tab) always shows fresh bookings.
  useEffect(() => {
    if (!authenticated) return;
    const onShow = () => { if (document.visibilityState === "visible") fetchDays(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("pageshow", onShow);
    return () => {
      document.removeEventListener("visibilitychange", onShow);
      window.removeEventListener("pageshow", onShow);
    };
  }, [authenticated, fetchDays]);

  async function refresh() {
    setRefreshing(true);
    await fetchDays();
    setRefreshing(false);
  }

  // Jump to a date (Today / Tomorrow buttons) — dates in Hawaii time.
  function hawaiiDate(daysAhead: number): string {
    return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Honolulu" }).format(
      new Date(Date.now() + daysAhead * 86400000)
    );
  }
  function jumpTo(dateStr: string) {
    setView("calendar");
    const [y, m] = dateStr.split("-").map(Number);
    setCurrentMonth({ year: y, month: m - 1 });
    setSelectedDay(
      days.find((d) => d.date === dateStr) || {
        date: dateStr,
        privateBooked: false,
        vanSeatsTaken: 0,
        vanSeatsTotal: 13,
        blocked: false,
        bookings: [],
      } as DayData
    );
    setTimeout(() => document.getElementById("day-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
  }

  async function signOut() {
    await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
    setPassword("");
    setAuthenticated(false);
  }

  // A light tap on every button and link on this page (Nov 9, 2026 — Trey):
  // calendar days, month arrows, block toggles, the phone menu, sign in/out.
  // Listens once for the whole page, so new buttons get it automatically.
  useEffect(() => {
    const onTap = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(
        'button:not([disabled]), a[href], [role="menuitem"], input[type="submit"], input[type="checkbox"]:not([disabled]):not(.tick-overlay)'
      );
      if (el && !(el as HTMLElement).closest('label[aria-hidden="true"]')) haptic("tap");
    };
    document.addEventListener("click", onTap, true);
    return () => document.removeEventListener("click", onTap, true);
  }, []);

  if (checking) {
    return <div className="min-h-screen bg-palm-950" aria-busy="true" />;
  }

  // Password gate — checked on the server; signing in keeps this phone signed in for 30 days.
  if (!authenticated) {
    return (
      <div className="min-h-screen bg-sand-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-sm w-full">
          <h1 className="font-display text-2xl font-bold text-palm-900 mb-2">
            Admin Access
          </h1>
          <p className="text-lava-500 text-sm mb-6">
            Enter your admin password to manage bookings.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              // Checked on the SERVER now (Oct 28, 2026); the old check lived
              // in this file, readable by anyone who opened the page source.
              const res = await fetch("/api/admin/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ password }),
              });
              if (res.ok) {
                setAuthError("");
                setAuthenticated(true);
                haptic("success");
              } else {
                setAuthError("Incorrect password");
                haptic("error");
              }
            }}
          >
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-lg border border-sand-300 focus:border-palm-500 focus:ring-2 focus:ring-palm-500/20 outline-none text-sm mb-4"
              placeholder="Enter password"
            />
            {authError && (
              <p className="text-sm text-red-600 mb-3">{authError}</p>
            )}
            <Tick block>
              <button type="submit" className="w-full btn-primary">
                Sign In
              </button>
            </Tick>
          </form>
        </div>
      </div>
    );
  }

  const daysInMonth = new Date(
    currentMonth.year,
    currentMonth.month + 1,
    0
  ).getDate();
  const firstDayOfWeek = new Date(
    currentMonth.year,
    currentMonth.month,
    1
  ).getDay();

  function getDayData(day: number): DayData | undefined {
    const dateStr = `${currentMonth.year}-${String(currentMonth.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return days.find((d) => d.date === dateStr);
  }

  return (
    <div className="min-h-screen bg-sand-100">
      {/* Header */}
      <header
        className="bg-palm-950 px-6 pb-4"
        style={{ paddingTop: "calc(1rem + env(safe-area-inset-top, 0px))" }}
      >
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-xl font-bold text-sand-50">
              Summit O&apos;ahu <span className="text-gold-400">Admin</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <Tick>
              <button
                onClick={refresh}
                disabled={refreshing}
                aria-label="Refresh bookings"
                className="text-sand-300 text-sm hover:text-sand-100 disabled:opacity-50"
              >
                {refreshing ? "Refreshing…" : "↻ Refresh"}
              </button>
            </Tick>
            <Tick>
              <button onClick={signOut} className="text-sand-400 text-sm hover:text-sand-200">
                Sign Out
              </button>
            </Tick>
          </div>
        </div>
        {/* One tap to today's or tomorrow's guests (Nov 10, 2026) */}
        <div className="max-w-6xl mx-auto mt-3 flex gap-2">
          <Tick block className="flex-1 sm:flex-none">
            <button
              onClick={() => jumpTo(hawaiiDate(0))}
              className="w-full rounded-lg bg-palm-800 text-sand-50 text-sm font-semibold px-4 py-2 hover:bg-palm-700"
            >
              Today
            </button>
          </Tick>
          <Tick block className="flex-1 sm:flex-none">
            <button
              onClick={() => jumpTo(hawaiiDate(1))}
              className="w-full rounded-lg bg-gold-400 text-palm-950 text-sm font-semibold px-4 py-2 hover:bg-gold-300"
            >
              Tomorrow
            </button>
          </Tick>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex rounded-xl bg-sand-200 p-1 mb-6 max-w-xs" role="tablist" aria-label="Admin view">
          {(["calendar", "numbers"] as const).map((v) => (
            <Tick key={v} block className="flex-1">
              <button
                role="tab"
                aria-selected={view === v}
                onClick={() => setView(v)}
                className={`w-full rounded-lg py-2 text-sm font-semibold capitalize transition-colors ${
                  view === v ? "bg-white text-palm-900 shadow" : "text-palm-700 hover:text-palm-900"
                }`}
              >
                {v}
              </button>
            </Tick>
          ))}
        </div>

        {view === "numbers" ? (
          <MonthNumbers
            days={days}
            monthName={monthName}
            loading={refreshing}
            error={loadError}
            onPrev={() =>
              setCurrentMonth((prev) =>
                prev.month === 0 ? { year: prev.year - 1, month: 11 } : { ...prev, month: prev.month - 1 }
              )
            }
            onNext={() =>
              setCurrentMonth((prev) =>
                prev.month === 11 ? { year: prev.year + 1, month: 0 } : { ...prev, month: prev.month + 1 }
              )
            }
          />
        ) : (
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Calendar */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <Tick>
                <button
                  onClick={() =>
                    setCurrentMonth((prev) =>
                      prev.month === 0
                        ? { year: prev.year - 1, month: 11 }
                        : { ...prev, month: prev.month - 1 }
                    )
                  }
                  className="p-2 hover:bg-sand-100 rounded-lg"
                >
                  ←
                </button>
                </Tick>
                <h2 className="font-display text-xl font-semibold text-palm-900">
                  {monthName}
                </h2>
                <Tick>
                <button
                  onClick={() =>
                    setCurrentMonth((prev) =>
                      prev.month === 11
                        ? { year: prev.year + 1, month: 0 }
                        : { ...prev, month: prev.month + 1 }
                    )
                  }
                  className="p-2 hover:bg-sand-100 rounded-lg"
                >
                  →
                </button>
                </Tick>
              </div>

              <div className="grid grid-cols-7 gap-2 mb-2">
                {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                  (d) => (
                    <div
                      key={d}
                      className="text-center text-xs font-bold text-lava-400 py-2"
                    >
                      {d}
                    </div>
                  )
                )}
              </div>

              <div className="grid grid-cols-7 gap-2">
                {Array.from({ length: firstDayOfWeek }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}

                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const data = getDayData(day);
                  const hasBookings =
                    data &&
                    (data.privateBooked ||
                      data.vanSeatsTaken > 0 ||
                      (!data.blocked && !data.privateBooked && (data.halfDaySeatsTaken || 0) > 0));
                  const isBlocked = data?.blocked;

                  return (
                    <Tick key={day} block>
                    <button
                      onClick={() => {
                        const dateStr = `${currentMonth.year}-${String(currentMonth.month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
                        const d = data || {
                          date: dateStr,
                          privateBooked: false,
                          vanSeatsTaken: 0,
                          vanSeatsTotal: 13,
                          blocked: false,
                          bookings: [],
                        };
                        setSelectedDay(d);
                      }}
                      className={`w-full h-full p-2 rounded-lg text-sm text-center transition-all hover:shadow-md ${
                        isBlocked
                          ? "bg-red-100 text-red-700"
                          : hasBookings
                            ? "bg-palm-100 text-palm-800 font-semibold"
                            : "bg-sand-50 hover:bg-sand-100"
                      }`}
                    >
                      <div className="font-medium">{day}</div>
                      {data?.privateBooked && (
                        <div className="text-[10px] text-palm-600 mt-0.5">
                          PVT
                        </div>
                      )}
                      {data && data.vanSeatsTaken > 0 && (
                        <div className="text-[10px] text-ocean-600 mt-0.5">
                          {data.vanSeatsTotal - data.vanSeatsTaken} seats
                        </div>
                      )}
                      {data && !data.blocked && !data.privateBooked && (data.halfDaySeatsTaken || 0) > 0 && (
                        <div className="text-[10px] text-gold-700 mt-0.5">
                          ½ {(data.halfDaySeatsTotal || 3) - (data.halfDaySeatsTaken || 0)} left
                        </div>
                      )}
                    </button>
                    </Tick>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Day Detail Panel */}
          <div>
            <div id="day-panel" className="bg-white rounded-2xl shadow-lg p-6 sticky top-6 scroll-mt-4">
              {selectedDay ? (
                <>
                  <h3 className="font-display text-lg font-semibold text-palm-900 mb-4">
                    {new Date(selectedDay.date + "T12:00:00").toLocaleDateString(
                      "en-US",
                      {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </h3>

                  <div className="space-y-3 mb-6 text-sm">
                    {(() => {
                      // Private tour status (Dec 4, 2026, Trey): a private tour
                      // needs a whole vehicle. Same rules as the website — the
                      // van is out once any small-group seat is sold or it's
                      // blocked; the Mercedes is out once a half-day or private
                      // Mercedes is booked or it's blocked. Before this the line
                      // only said BOOKED when a private tour itself was booked.
                      const d = selectedDay;
                      const bl = d.blocks || [];
                      const vanOpen = !d.blocked && !bl.includes("van") && d.vanSeatsTaken === 0;
                      const mercOpen = !d.blocked && !bl.includes("mercedes") && !d.mercedesBooked;
                      const [label, tone] = d.privateBooked
                        ? ["BOOKED", "text-palm-600 font-semibold"]
                        : vanOpen && mercOpen
                        ? ["Available (van or Mercedes)", "text-palm-600"]
                        : vanOpen
                        ? ["Van only (Mercedes taken)", "text-amber-700 font-semibold"]
                        : mercOpen
                        ? ["Mercedes only, up to 4 (van has guests)", "text-amber-700 font-semibold"]
                        : ["Not available", "text-red-600 font-semibold"];
                      return (
                        <div className="flex justify-between gap-3">
                          <span className="text-lava-500 shrink-0">Private Tour</span>
                          <span className={`text-right ${tone}`}>{label}</span>
                        </div>
                      );
                    })()}
                    <div className="flex justify-between">
                      <span className="text-lava-500">Van Seats</span>
                      <span className="font-semibold">
                        {selectedDay.vanSeatsTotal -
                          selectedDay.vanSeatsTaken}{" "}
                        / {selectedDay.vanSeatsTotal} available
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-lava-500">Half-Day Seats (Mercedes)</span>
                      <span className="font-semibold">
                        {(selectedDay.halfDaySeatsTotal ?? 3) -
                          (selectedDay.halfDaySeatsTaken ?? 0)}{" "}
                        / {selectedDay.halfDaySeatsTotal ?? 3} available
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-lava-500">Whole day</span>
                      <span
                        className={
                          selectedDay.blocked
                            ? "text-red-600 font-semibold"
                            : "text-palm-600 font-semibold"
                        }
                      >
                        {selectedDay.blocked ? "BLOCKED" : "Open"}
                      </span>
                    </div>
                  </div>

                  {/* Block / Unblock — writes to the Bookings sheet (Oct 28, 2026) */}
                  {(() => {
                    const blocks = selectedDay.blocks || [];
                    const rows: { v: "ALL" | "van" | "mercedes"; label: string }[] = [
                      { v: "ALL", label: "Whole day" },
                      { v: "van", label: "Van only" },
                      { v: "mercedes", label: "Mercedes only" },
                    ];
                    return (
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-palm-800 uppercase tracking-wide">
                          Block this date
                        </div>
                        {rows.map(({ v, label }) => {
                          // A REAL on/off switch (Nov 10, 2026): since iOS 26.5 an
                          // iPhone only gives its "tick" when you flip a real switch
                          // yourself, so these are native switches, not buttons.
                          const saved = blocks.includes(v);
                          const on = pendingBlock?.key === `${selectedDay.date}:${v}` ? pendingBlock.on : saved;
                          return (
                            <label
                              key={v}
                              className={`w-full py-2 px-3 rounded-lg text-sm font-semibold flex justify-between items-center gap-3 transition-colors cursor-pointer ${
                                blockBusy ? "opacity-60" : ""
                              } ${on ? "bg-red-100 text-red-700" : "bg-sand-100 text-palm-800"}`}
                            >
                              <span className="flex flex-col">
                                <span>{label}</span>
                                <span className="text-xs font-medium">{on ? "Blocked" : "Open"}</span>
                              </span>
                              <input
                                type="checkbox"
                                {...({ switch: "" } as Record<string, string>)}
                                role="switch"
                                aria-checked={on}
                                aria-label={`Block ${label.toLowerCase()}`}
                                checked={on}
                                disabled={blockBusy}
                                onChange={(e) => {
                                  setPendingBlock({ key: `${selectedDay.date}:${v}`, on: e.target.checked });
                                  changeBlock(selectedDay.date, v, e.target.checked);
                                }}
                                className="admin-switch"
                                style={{ accentColor: "#dc2626", width: "2.6rem", height: "1.5rem" }}
                              />
                            </label>
                          );
                        })}
                        {blockMsg && (
                          <p className="text-xs text-lava-600 pt-1">{blockMsg}</p>
                        )}
                        {blockBusy && <p className="text-xs text-lava-400">Saving…</p>}
                      </div>
                    );
                  })()}

                  {/* Bookings List */}
                  {selectedDay.bookings &&
                    selectedDay.bookings.length > 0 && (
                      <div className="mt-6">
                        <h4 className="font-semibold text-sm text-palm-800 mb-3">
                          Bookings
                        </h4>
                        <div className="space-y-3">
                          {selectedDay.bookings.map(
                            (booking: any, i: number) => (
                              <div
                                key={i}
                                className="bg-sand-50 rounded-lg p-3 text-xs"
                              >
                                <div className="font-semibold text-palm-800">
                                  {booking.name}
                                </div>
                                <div className="text-lava-500 mt-1">
                                  {booking.tourType} · {booking.partySize}{" "}
                                  guest(s)
                                </div>
                                <div className="text-lava-500">
                                  {booking.hotel}
                                </div>
                                <div className="text-lava-400 break-all">
                                  {booking.email ? (
                                    <a href={`mailto:${booking.email}`} className="underline decoration-dotted underline-offset-2">
                                      {booking.email}
                                    </a>
                                  ) : null}
                                </div>
                                {/* Tap for Text / WhatsApp / Call / Copy (Oct 29, 2026) */}
                                <div className="mt-1">
                                  <PhoneActions phone={booking.phone} name={booking.name} hotel={booking.hotel} />
                                </div>
                                {booking.conciergeRef && (
                                  <div className="text-gold-600 mt-1">
                                    Concierge: {booking.conciergeRef}
                                  </div>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      </div>
                    )}
                </>
              ) : (
                <div className="text-center text-lava-400 py-8">
                  <p className="text-sm">
                    Select a day on the calendar to view details
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
