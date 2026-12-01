"use client";

import { useEffect, useRef, useState } from "react";
import Tick from "./Tick";
import { HHV_MAP_JPEG_BASE64 } from "./hhvMap";

/**
 * Tap a guest's phone number on /admin -> Text / WhatsApp / Call / Copy
 * (Oct 29, 2026 — Trey). Numbers in the sheet come in several shapes:
 * "+1 8085551234" (website), "8082034103" (older US rows), "447722599665"
 * (GetYourGuide: country code, no plus), "'+15145318787". All are turned into
 * one international number; a bare 10-digit number is taken to be US/Canada.
 */
export function toInternational(raw: string): string {
  const s = String(raw || "").trim().replace(/^'/, "");
  const digits = s.replace(/\D/g, "");
  if (!digits) return "";
  if (s.startsWith("+")) return digits;
  if (digits.length === 10) return "1" + digits;
  return digits;
}

/** Hotel name only: "Moana Surfrider, A Westin…, 2365 Kalakaua Ave" -> "Moana Surfrider". */
function shortHotel(h?: string): string {
  return String(h || "").split(",")[0].trim();
}

/**
 * Trey's night-before message (Oct 31, 2026), used for BOTH Text and WhatsApp.
 * [time] is filled from the "Pickup time" box in the menu; left blank, the
 * placeholder stays in so it can be typed in the chat.
 */
export type Guide = "Trey" | "Nikki";

/**
 * Hilton Hawaiian Village guests are picked up at one spot, the Grand Islander
 * bus depot (1st floor, Paoa Pl side), not at their own tower (Trey, Nov 30,
 * 2026). Matches the resort and its towers, but NOT the separate Hilton Waikiki
 * Beach / Hilton Garden Inn. A text link can't carry a picture, so the menu
 * attaches the map (built into the admin app, not on the website) through the
 * phone's share sheet, or copies it to paste into the thread (Trey: no links
 * for guests).
 */
export function isHHV(hotel?: string): boolean {
  const h = String(hotel || "").toLowerCase();
  return (
    /hilton hawaiian village|\bhhv\b/.test(h) ||
    /\b(tapa|rainbow|ali'?i|alii|kalia|diamond ?head|lagoon) tower\b/.test(h) && /hilton|hawaiian village/.test(h) ||
    /grand islander|grand waikikian|lagoon tower by hilton/.test(h)
  );
}
const HHV_SPOT = "the Grand Islander Bus Depot (1st floor) at the Hilton Hawaiian Village";

function nightBeforeMessage(guide: Guide, first: string, hotel: string, time: string, hhv = false): string {
  const h = hotel || "[hotel name]";
  const t = time.trim() || "[time]";
  const hi = `Aloha, ${first || "there"}!\n\n`;
  if (guide === "Nikki" && hhv) {
    const nt = /\b[ap]\.?m\.?$/i.test(t) ? t : `${t} AM`;
    return (
      hi +
      `This is Nikki from Summit Oahu Tours. I’ll be your tour guide tomorrow.\n` +
      `I’ll meet you at ${HHV_SPOT} at ${nt} for your Circle Island Tour.\n\n` +
      `Cash is preferred for lunch (~$20/person), but they will accept a credit/debit card with a photo ID. ` +
      `Let me know if you have any other questions, otherwise I will see you in the morning!🌴\n\n` +
      `Mahalo!`
    );
  }
  if (hhv) {
    return (
      hi +
      `This is Trey with Summit O'ahu. I'll be your guide on your journey around this beautiful island tomorrow. ` +
      `I will pick you up at ${HHV_SPOT} at ${t} tomorrow morning.\n\n` +
      `Cash is preferred for lunch (~$20/person), but they will accept a credit/debit card with a photo ID. ` +
      `Let me know if you have any other questions, otherwise I will see you in the morning!\n\n` +
      `Mahalo!`
    );
  }
  if (guide === "Nikki") {
    // Nikki's own wording (Oct 31, 2026). Her time always reads "… AM":
    // "6:15" becomes "6:15 AM"; a time already typed with AM/PM is left alone.
    const nt = /\b[ap]\.?m\.?$/i.test(t) ? t : `${t} AM`;
    return (
      hi +
      `This is Nikki from Summit Oahu Tours. I’ll be your tour guide tomorrow.\n` +
      `I’ll meet you at ${h} at ${nt} for your Circle Island Tour.\n\n` +
      `Cash is preferred for lunch (~$20/person), but they will accept a credit/debit card with a photo ID. ` +
      `Let me know if you have any other questions, otherwise I will see you in the morning!🌴\n\n` +
      `Mahalo!`
    );
  }
  return (
    hi +
    `This is Trey with Summit O'ahu. I'll be your guide on your journey around this beautiful island tomorrow. ` +
    `I will be at your hotel, ${h}, at ${t} tomorrow morning.\n\n` +
    `Cash is preferred for lunch (~$20/person), but they will accept a credit/debit card with a photo ID. ` +
    `Let me know if you have any other questions, otherwise I will see you in the morning!\n\n` +
    `Mahalo!`
  );
}

// The last guide picked is remembered on this phone/computer, so Nikki's
// phone defaults to Nikki. Storage can be unavailable (private mode) — then
// it simply starts on Trey.
function savedGuide(): Guide {
  try { return localStorage.getItem("summit-admin-guide") === "Nikki" ? "Nikki" : "Trey"; } catch { return "Trey"; }
}

export default function PhoneActions({ phone, name, hotel }: { phone: string; name?: string; hotel?: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState("");
  const [guide, setGuideState] = useState<Guide>("Trey");
  useEffect(() => { setGuideState(savedGuide()); }, []);
  function setGuide(g: Guide) {
    setGuideState(g);
    try { localStorage.setItem("summit-admin-guide", g); } catch {}
  }
  const ref = useRef<HTMLSpanElement>(null);
  const intl = toInternational(phone);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  if (!intl) return <span>{phone || "—"}</span>;

  const plus = "+" + intl;
  const first = (name || "").split(" ")[0];
  const hhv = isHHV(hotel);
  const plainMsg = nightBeforeMessage(guide, first, shortHotel(hotel), time, hhv);
  const msg = encodeURIComponent(plainMsg);
  const [mapNote, setMapNote] = useState("");

  function mapFile(): File {
    const bin = atob(HHV_MAP_JPEG_BASE64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new File([bytes], "HHV-pickup-Grand-Islander-bus-depot.jpg", { type: "image/jpeg" });
  }
  // Message + map in one go, through the phone's share sheet. iOS never lets a
  // page fill in the share sheet's "To:" field, so the guest's NUMBER is copied
  // first — paste it into "To:" (Trey, Nov 30, 2026).
  async function shareWithMap() {
    setMapNote("");
    const file = mapFile();
    try { await navigator.clipboard.writeText(plus); } catch {}
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], text: plainMsg });
        return;
      }
      setMapNote("This phone can't share photos from here — use Copy map instead.");
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setMapNote("Couldn't open the share sheet — use Copy map instead.");
    }
  }
  // Copies the map as a picture, to paste into the guest's text thread.
  async function copyMapImage(): Promise<boolean> {
    try {
      const png = new Promise<Blob>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const c = document.createElement("canvas");
          c.width = img.naturalWidth; c.height = img.naturalHeight;
          c.getContext("2d")!.drawImage(img, 0, 0);
          c.toBlob((b) => (b ? resolve(b) : reject(new Error("no image"))), "image/png");
        };
        img.onerror = reject;
        img.src = "data:image/jpeg;base64," + HHV_MAP_JPEG_BASE64;
      });
      await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
      return true;
    } catch {
      return false;
    }
  }
  async function copyMap() {
    setMapNote("");
    setMapNote((await copyMapImage()) ? "Map copied — paste it into the guest's text." : "Couldn't copy the map on this device.");
  }
  // HHV guests (Trey, Nov 30, 2026): Text / WhatsApp first copy the map, then
  // open the guest's own thread with the number AND the message already filled
  // in. In the message box: tap → Paste → the map joins the text → send.
  async function openWithMap(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    if (!hhv) return;              // everyone else: the link just opens as before
    e.preventDefault();
    const ok = await copyMapImage();
    setMapNote(ok ? "Map copied — in the message box tap, Paste, then send." : "Couldn't copy the map — send it separately.");
    window.location.href = href;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(plus);
    } catch {
      // Older browsers: fall back to a hidden text box.
      const t = document.createElement("textarea");
      t.value = plus;
      document.body.appendChild(t);
      t.select();
      document.execCommand("copy");
      t.remove();
    }
    setCopied(true);
    setTimeout(() => { setCopied(false); setOpen(false); }, 1200);
  }

  const item =
    "flex items-center gap-2 w-full px-3 py-2 text-sm text-palm-800 hover:bg-sand-100 text-left";

  return (
    <span ref={ref} className="relative inline-block">
      <Tick>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="text-palm-700 font-semibold underline decoration-dotted underline-offset-2 hover:text-palm-900"
          aria-haspopup="menu"
          aria-expanded={open}
        >
          {plus}
        </button>
      </Tick>
      {open && (
        <span
          role="menu"
          className="absolute z-20 left-0 mt-1 w-56 rounded-lg bg-white shadow-xl ring-1 ring-sand-200 py-1 block"
        >
          <span className="block px-3 pt-2 pb-1">
            <span className="block text-[11px] font-semibold text-lava-500 uppercase tracking-wide">
              Guide
            </span>
            {/* A real on/off switch (Nov 10, 2026) so an iPhone gives its tick:
                off = Trey, on = Nikki. */}
            <label className="mt-1 flex items-center justify-between gap-2 text-sm font-semibold cursor-pointer">
              <span className={guide === "Trey" ? "text-palm-800" : "text-lava-400"}>Trey</span>
              <input
                type="checkbox"
                {...({ switch: "" } as Record<string, string>)}
                role="switch"
                aria-label="Guide: on for Nikki, off for Trey"
                aria-checked={guide === "Nikki"}
                checked={guide === "Nikki"}
                onChange={(e) => setGuide(e.target.checked ? "Nikki" : "Trey")}
                style={{ accentColor: "#2f6b4f", width: "2.6rem", height: "1.5rem" }}
              />
              <span className={guide === "Nikki" ? "text-palm-800" : "text-lava-400"}>Nikki</span>
            </label>
          </span>
          <span className="block px-3 pt-1 pb-1">
            <label className="block text-[11px] font-semibold text-lava-500 uppercase tracking-wide">
              Pickup time
            </label>
            <input
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="e.g. 6:15 AM"
              className="mt-1 w-full rounded-md border border-sand-300 px-2 py-1 text-sm focus:border-palm-500 outline-none"
            />
          </span>
          {hhv && (
            <span className="block mx-3 mt-1 mb-1 rounded-md bg-gold-100 px-2 py-1 text-[11px] font-semibold text-palm-900">
              Hilton Hawaiian Village — message says Grand Islander Bus Depot
            </span>
          )}
          {/* "?&body=" works on both iPhone and Android Messages. */}
          <Tick block>
            <a
              role="menuitem"
              className={item}
              href={`sms:${plus}?&body=${msg}`}
              onClick={(e) => openWithMap(e, `sms:${plus}?&body=${msg}`)}
            >
              💬 Text (SMS){hhv ? " + map" : ""}
            </a>
          </Tick>
          <Tick block>
            <a
              role="menuitem"
              className={item}
              href={`https://wa.me/${intl}?text=${msg}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => openWithMap(e, `https://wa.me/${intl}?text=${msg}`)}
            >
              🟢 WhatsApp{hhv ? " + map" : ""}
            </a>
          </Tick>
          {hhv && (
            <>
              <Tick block>
                <button role="menuitem" type="button" className={item} onClick={shareWithMap}>
                  📤 Share text + map
                </button>
              </Tick>
              <Tick block>
                <button role="menuitem" type="button" className={item} onClick={copyMap}>
                  🗺️ Copy map
                </button>
              </Tick>
              {mapNote && <span className="block px-3 py-1 text-[11px] text-lava-500">{mapNote}</span>}
            </>
          )}
          <Tick block>
            <a role="menuitem" className={item} href={`tel:${plus}`}>📞 Call</a>
          </Tick>
          <Tick block>
            <button role="menuitem" type="button" className={item} onClick={copy}>
              {copied ? "✓ Copied" : "📋 Copy number"}
            </button>
          </Tick>
        </span>
      )}
    </span>
  );
}
