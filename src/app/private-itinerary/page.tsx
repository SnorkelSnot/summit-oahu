import Navbar from "@/components/Navbar";
import TourStops from "@/components/TourStops";
import Footer from "@/components/Footer";
import Link from "next/link";
import JsonLd, { TRIPS, pageToursSchema } from "@/components/JsonLd";
import { pageMeta } from "@/lib/pageMeta";
import { PRIVATE_MERCEDES_PRICE, PRIVATE_VAN_PRICE } from "@/lib/tours";

export const metadata = pageMeta({
  path: "/private-itinerary",
  title: "Private Oahu Circle Island Tour from Waikiki — Mercedes or Passenger Van",
  description: `Private circle island tours of Oahu from Waikiki, Ko Olina or Turtle Bay: Mercedes GLC 300 for 1–4 guests, $${PRIVATE_MERCEDES_PRICE.toLocaleString("en-US")} per tour, or a passenger van for up to 13 guests, $${PRIVATE_VAN_PRICE.toLocaleString("en-US")} per tour, tax included. You choose the departure time. Available in English or Turkish.`,
});

export default function PrivateItineraryPage() {
  return (
    <main className="bg-palm-950">
      <JsonLd
        data={pageToursSchema({ name: "Private Oahu Tours", path: "/private-itinerary" }, [
          TRIPS.privateMercedes(),
          TRIPS.privateVan(),
        ])}
      />
      <Navbar />
      <div className="pt-20">
        <TourStops variant="private" />
      </div>

      {/* Key facts + CTA */}
      <div className="section-padding !pt-0 bg-palm-950">
        <div className="max-w-3xl mx-auto text-center">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-10 text-left">
            {[
              ["Mercedes GLC 300", `1–4 guests · $${PRIVATE_MERCEDES_PRICE.toLocaleString("en-US")} per tour`],
              ["Passenger van", `Up to 13 guests · $${PRIVATE_VAN_PRICE.toLocaleString("en-US")} per tour`],
              ["Pickup", "Waikīkī, Ko Olina or Turtle Bay"],
              ["Departure and language", "You choose the time · English or Turkish"],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-palm-800/60 bg-palm-900/40 p-4">
                <div className="text-[11px] uppercase tracking-wider text-gold-400/80">{k}</div>
                <div className="text-sand-50 text-sm font-semibold mt-1">{v}</div>
              </div>
            ))}
          </div>
          <Link href="/book?tour=private" className="btn-gold text-base px-12 py-5">
            Book Your Private Tour
          </Link>
          <p className="text-sand-400/60 text-xs mt-4">
            Prices include Hawai&#699;i GET. Food and drinks not included. Private tours: full refund with 7
            days&apos; notice (see{" "}
            <Link href="/cancellation" className="underline underline-offset-2 hover:text-sand-300">
              Cancellation Policy
            </Link>
            ).
          </p>
          <p className="text-sand-400/60 text-xs mt-2">
            Guided in Turkish?{" "}
            <Link href="/turkish-speaking-tour-guide-oahu" className="underline underline-offset-2 hover:text-sand-300">
              Turkish-speaking tour guide on Oahu
            </Link>
            .
          </p>
        </div>
      </div>

      <Footer />
    </main>
  );
}
