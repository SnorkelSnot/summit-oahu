import { NextRequest, NextResponse } from "next/server";
import { phoneLooksValid } from "@/lib/phone";
import { domainAcceptsMail } from "@/lib/emailDomain";
import { stripe, calculatePrice, type BookingDetails } from "@/lib/stripe";
import { checkAvailability } from "@/lib/availability";
import { isPrivateOnlyHotel } from "@/lib/hotels";
import {
  HALF_DAY_MAX_SEATS,
  HALF_DAY_NAME,
  VALID_TOUR_TYPES,
  isSeatTour,
  priceIncludesTax,
} from "@/lib/tours";

// Hawaiʻi GET — Oʻahu maximum pass-on rate (4.712%). Tariff No. 1, Rule 2:
// fares do not include the general excise tax; it is added to the fare and
// separately stated. Stripe applies the rate AFTER any promo discount, so
// tax is always computed on what the guest actually pays for the fare.
// The tax-rate objects are created in Stripe once and reused (found by
// metadata), so no Dashboard setup or env var is needed.
// Dec 2026: the small-group price ($156) INCLUDES GET, so it uses a second,
// "inclusive" rate — Stripe still shows the GET line, inside the $156.
const GET_METADATA_KEY = "summit_get_oahu";
const GET_INCL_METADATA_KEY = "summit_get_oahu_incl";
const cachedGetTaxRateIds: Record<string, string> = {};

async function getOahuGetTaxRateId(inclusive = false): Promise<string> {
  const key = inclusive ? GET_INCL_METADATA_KEY : GET_METADATA_KEY;
  if (cachedGetTaxRateIds[key]) return cachedGetTaxRateIds[key];
  const existing = await stripe.taxRates.list({ active: true, limit: 100 });
  const found = existing.data.find(
    (r) => r.metadata?.[key] === "yes" && r.inclusive === inclusive
  );
  if (found) {
    cachedGetTaxRateIds[key] = found.id;
    return found.id;
  }
  const created = await stripe.taxRates.create({
    display_name: "Hawaiʻi GET",
    percentage: 4.712,
    inclusive,
    country: "US",
    state: "HI",
    description:
      "Hawaii General Excise Tax, Oahu rate",
    metadata: { [key]: "yes" },
  });
  cachedGetTaxRateIds[key] = created.id;
  return created.id;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      tourType,
      vehicleType,
      partySize,
      date,
      name,
      email,
      phone,
      hotel,
      comments,
      conciergeRef,
      turkishTour,
      promoCode,
      waiverAccepted,
      waiverAcceptedAt,
      waiverVersion,
    } = body;

    // The liability waiver must be accepted before checkout — enforced
    // server-side so it can't be bypassed by skipping the UI.
    if (waiverAccepted !== true) {
      return NextResponse.json(
        {
          error:
            "Please read and accept the Liability Waiver before booking.",
        },
        { status: 400 }
      );
    }
    const waiverStamp = `WAIVER v${waiverVersion || "?"} accepted ${
      waiverAcceptedAt || new Date().toISOString()
    } by ${name}`;

    const isTurkishTour = turkishTour === true || turkishTour === "true";

    // The Turkish-guided tour is only offered as a private tour
    if (isTurkishTour && tourType !== "private") {
      return NextResponse.json(
        {
          error:
            "Türkçe rehberli turlar yalnızca özel tur olarak sunulmaktadır. — Turkish-guided tours are offered as private tours only.",
        },
        { status: 400 }
      );
    }

    // Promo code lookup — codes live in Stripe (Product Catalog > Coupons,
    // then Promotion codes), so Trey can create/disable/expire them from the
    // Stripe Dashboard with no code change or deploy. We look the code up
    // server-side (never trust a client-computed discount) and attach it to
    // the Checkout Session below.
    let discounts: { promotion_code: string }[] | undefined;
    let promoCodeApplied = "";

    if (typeof promoCode === "string" && promoCode.trim()) {
      const normalizedCode = promoCode.trim().toUpperCase();
      const found = await stripe.promotionCodes.list({
        code: normalizedCode,
        active: true,
        limit: 1,
      });
      const promo = found.data[0];
      if (!promo) {
        return NextResponse.json(
          { error: "That promo code isn't valid or has expired." },
          { status: 400 }
        );
      }
      discounts = [{ promotion_code: promo.id }];
      promoCodeApplied = normalizedCode;
    }

    // Tag Turkish tour requests / promo codes in the comments so both flow
    // through the webhook to the booking sheet, admin email, and SMS.
    const taggedComments = `${isTurkishTour ? "[TÜRKÇE TUR] " : ""}${
      promoCodeApplied ? `[PROMO: ${promoCodeApplied}] ` : ""
    }${comments || ""}`.trim();

    // Validate required fields
    if (!tourType || !date || !name || !email || !phone || !hotel) {
      return NextResponse.json(
        { error: "Please fill in all required fields." },
        { status: 400 }
      );
    }

    // Email domain must accept mail (Oct 28, 2026 — a "gmail.con" confirmation
    // vanished without even bouncing). Only a definite "no" blocks; if DNS
    // can't answer, the booking goes ahead.
    if ((await domainAcceptsMail(String(email))) === false) {
      return NextResponse.json(
        { error: "That email address can't receive mail — please check the part after the @." },
        { status: 400 }
      );
    }

    // Phone: any country, but it must look like a real number (Oct 2026).
    if (!phoneLooksValid(String(phone))) {
      return NextResponse.json(
        { error: "Please enter a valid phone number, including the country code." },
        { status: 400 }
      );
    }

    // Validate tour type
    if (!VALID_TOUR_TYPES.includes(tourType)) {
      return NextResponse.json(
        { error: "Invalid tour type." },
        { status: 400 }
      );
    }

    // Ko'Olina / North Shore pickups are private-tour only
    if (isSeatTour(tourType) && isPrivateOnlyHotel(hotel)) {
      return NextResponse.json(
        {
          error:
            "Ko'Olina and North Shore pickups are available for private tours only. Please choose a Waikiki pickup or book a private tour.",
        },
        { status: 400 }
      );
    }

    // Normalize & validate party size before any checks
    const partySizeNum = parseInt(partySize, 10);
    const maxParty = tourType === "half-day" ? HALF_DAY_MAX_SEATS : 13;
    if (!Number.isFinite(partySizeNum) || partySizeNum < 1 || partySizeNum > maxParty) {
      return NextResponse.json(
        { error: "Invalid party size." },
        { status: 400 }
      );
    }

    // Check availability
    const avail = await checkAvailability(
      date,
      tourType,
      partySizeNum,
      tourType === "half-day" ? "mercedes" : vehicleType
    );
    if (!avail.available) {
      return NextResponse.json(
        { error: avail.reason || "Date not available." },
        { status: 400 }
      );
    }

    // The half-day always runs in the Mercedes, whatever the client sent.
    const vehicle =
      tourType === "half-day"
        ? "mercedes"
        : tourType === "small-group"
          ? "van"
          : vehicleType || "mercedes";

    // Calculate price
    const booking: BookingDetails = {
      tourType,
      vehicleType: vehicle,
      partySize: partySizeNum,
      date,
      name,
      email,
      phone,
      hotel,
      comments,
      conciergeRef,
    };

    const priceInCents = calculatePrice(booking);

    // Build description
    const tourLabel =
      (tourType === "private"
        ? `Private ${vehicleType === "van" ? "Van" : "Mercedes"} Tour`
        : tourType === "half-day"
          ? HALF_DAY_NAME
          : "Small Group Circle Island Tour") +
      (isTurkishTour ? " (Türkçe Tur)" : "");

    const formattedDate = new Date(date + "T12:00:00").toLocaleDateString(
      "en-US",
      {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }
    );

    // GET is separately stated (Tariff Rule 2), shown inside the price —
    // every tour is tax included since Dec 10, 2026.
    const getTaxRateId = await getOahuGetTaxRateId(priceIncludesTax(tourType));

    // Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "payment",
      customer_email: email,
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `Summit O'ahu \u2014 ${tourLabel}`,
              description: `${formattedDate} | ${partySize} guest${partySize > 1 ? "s" : ""} | Pickup: ${hotel}`,
              images: [
                `${process.env.NEXT_PUBLIC_SITE_URL || "https://summitoahu.com"}/images/og-image.jpg`,
              ],
            },
            unit_amount: priceInCents,
          },
          quantity: 1,
          tax_rates: [getTaxRateId],
        },
      ],
      ...(discounts ? { discounts } : { allow_promotion_codes: true }),
      metadata: {
        tourType,
        vehicleType: vehicle,
        partySize: String(partySize),
        date,
        name,
        email,
        phone,
        hotel,
        comments: [taggedComments, `[${waiverStamp}]`]
          .filter(Boolean)
          .join(" ")
          .slice(0, 500),
        conciergeRef: conciergeRef || "",
        turkishTour: isTurkishTour ? "yes" : "no",
        promoCode: promoCodeApplied || "",
        waiverAccepted: "yes",
        waiverVersion: String(waiverVersion || ""),
        waiverAcceptedAt: String(waiverAcceptedAt || ""),
      },
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/thank-you?session_id={CHECKOUT_SESSION_ID}${isTurkishTour ? "&lang=tr" : ""}`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"}/book?tour=${tourType}${isTurkishTour ? "&lang=tr" : ""}`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error("Checkout error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create checkout session." },
      { status: 500 }
    );
  }
}
