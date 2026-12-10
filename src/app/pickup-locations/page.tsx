import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd, { pageToursSchema } from "@/components/JsonLd";
import { BookCta, InfoSection, PageHeader, TextLink } from "@/components/InfoPage";
import { pageMeta } from "@/lib/pageMeta";
import { faqEntry } from "@/lib/faq";
import { koOlinaHotels, northShoreHotels, waikikiHotels } from "@/lib/hotels";
import { HALF_DAY_PICKUP, SMALL_GROUP_PICKUP_FROM } from "@/lib/tours";

export const metadata = pageMeta({
  path: "/pickup-locations",
  title: "Waikiki Hotel Pickup Locations for Our Oahu Tours",
  description: `Summit Oahu picks up at Waikiki hotels: the small-group circle island tour from ${SMALL_GROUP_PICKUP_FROM} and the half-day tour at ${HALF_DAY_PICKUP}. Private tours also pick up at Ko Olina and Turtle Bay.`,
});

function HotelList({ hotels }: { hotels: readonly string[] }) {
  return (
    <ul className="grid sm:grid-cols-2 gap-x-8 gap-y-2 text-sm">
      {hotels.map((h) => (
        <li key={h} className="flex gap-3">
          <span className="text-gold-400 shrink-0" aria-hidden="true">
            &bull;
          </span>
          <span>{h}</span>
        </li>
      ))}
    </ul>
  );
}

export default function PickupLocationsPage() {
  const where = faqEntry("Where and when is pickup");
  return (
    <main className="bg-palm-950">
      <JsonLd data={pageToursSchema({ name: "Pickup Locations", path: "/pickup-locations" }, [])} />
      <Navbar />

      <div className="section-padding !pb-12 pt-32 md:pt-40 bg-palm-950 space-y-14">
        <PageHeader label="Hotel Pickup" title="Waikiki Hotel Pickup Locations for Our Oahu Tours">
          <p>{where.a}</p>
        </PageHeader>

        <InfoSection heading="Waikīkī hotels">
          <p>
            The small-group circle island tour and the half-day tour pick up from these Waikīkī hotels. Choose your hotel
            from the list when you book.
          </p>
          <HotelList hotels={waikikiHotels} />
        </InfoSection>

        <InfoSection heading="Ko Olina and the North Shore: private tours only">
          <p>
            Ko Olina and North Shore pickups are for private tours only. Seat tours (the small-group circle island tour and
            the half-day tour) pick up in Waikīkī only.
          </p>
          <h3 className="font-display text-sm uppercase tracking-wider text-gold-400/80">Ko Olina</h3>
          <HotelList hotels={koOlinaHotels} />
          <h3 className="font-display text-sm uppercase tracking-wider text-gold-400/80">North Shore</h3>
          <HotelList hotels={northShoreHotels} />
        </InfoSection>

        <InfoSection heading="Pickup times and waiting">
          <p>
            The small-group circle island tour picks up from {SMALL_GROUP_PICKUP_FROM} and the half-day tour at{" "}
            {HALF_DAY_PICKUP}. Private tours set their own departure time. On the small-group tour we wait 10 minutes past
            your scheduled pickup time; after that the booking is treated as a no-show, so please be in your hotel lobby a
            few minutes early. If you&apos;re running late, call 808.203.4103 right away. See the{" "}
            <TextLink href="/cancellation">Cancellation Policy</TextLink>.
          </p>
          <p>
            The tours: <TextLink href="/circle-island-tour">small-group circle island tour</TextLink>,{" "}
            <TextLink href="/half-day-itinerary">half-day tour</TextLink>,{" "}
            <TextLink href="/private-itinerary">private tours</TextLink>.
          </p>
        </InfoSection>

        <BookCta href="/book" label="Book Your Tour" note="All prices include Hawai&#699;i GET. Food and drinks not included." />
      </div>

      <Footer hideCta />
    </main>
  );
}
