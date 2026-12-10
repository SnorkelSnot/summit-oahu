import Navbar from "@/components/Navbar";
import TourStops from "@/components/TourStops";
import Footer from "@/components/Footer";
import JsonLd, { TRIPS, pageToursSchema } from "@/components/JsonLd";
import { BookCta, BulletList, FactGrid, InfoSection, PageHeader, TextLink } from "@/components/InfoPage";
import { pageMeta } from "@/lib/pageMeta";
import { FULL_DAY_DURATION, TOURS } from "@/lib/site";
import { faqEntry } from "@/lib/faq";
import { SMALL_GROUP_MAX_SEATS, SMALL_GROUP_PICKUP_FROM, SMALL_GROUP_PRICE } from "@/lib/tours";

export const metadata = pageMeta({
  path: "/circle-island-tour",
  title: "Oahu Small-Group Circle Island Tour from Waikiki",
  description: `Full-day small-group circle island tour of Oahu from Waikiki: $${SMALL_GROUP_PRICE} per person, tax included, 1–${SMALL_GROUP_MAX_SEATS} guests, hotel pickup from ${SMALL_GROUP_PICKUP_FROM}, ${FULL_DAY_DURATION}. Diamond Head, Byodo-In Temple, the North Shore and Dole Plantation, guided live by the owners.`,
});

const QA = [
  "How big are the groups",
  "Who are the guides",
  "Is lunch included",
  "What is your cancellation policy",
  "Can children come",
  "Is Summit Oahu licensed",
].map(faqEntry);

export default function CircleIslandTourPage() {
  return (
    <main className="bg-palm-950">
      <JsonLd
        data={pageToursSchema({ name: "Circle Island Tour", path: "/circle-island-tour" }, [TRIPS.smallGroup()])}
      />
      <Navbar />

      <div className="section-padding !pb-12 pt-32 md:pt-40 bg-palm-950">
        <PageHeader label="Full-Day Small-Group Tour" title="Oahu Small-Group Circle Island Tour from Waikiki">
          <p>{TOURS.smallGroup.description}</p>
        </PageHeader>
        <div className="max-w-4xl mx-auto mt-10">
          <FactGrid
            facts={[
              ["Price", `$${SMALL_GROUP_PRICE} per person, Hawaii GET included`],
              ["Group size", `1–${SMALL_GROUP_MAX_SEATS} guests`],
              ["Pickup", `Waikīkī hotels from ${SMALL_GROUP_PICKUP_FROM}`],
              [
                "Length",
                `${FULL_DAY_DURATION.charAt(0).toUpperCase()}${FULL_DAY_DURATION.slice(1)}, back in Waikīkī in time for happy hour`,
              ],
            ]}
          />
        </div>
      </div>

      <TourStops />

      <div className="section-padding !pt-8 bg-palm-950 space-y-14">
        <InfoSection heading="Who this tour is for">
          <BulletList
            items={[
              "Visitors staying in Waikīkī who want to see the whole island in one day without renting a car.",
              "Solo travelers and couples: there is no minimum, and 1 guest can book.",
              "Guests who want the Byodo-In Temple and the North Shore in the same day, in a small group instead of a big bus.",
            ]}
          />
          <p>
            Not the right fit for hiking, snorkeling or water activities. The tour is sightseeing with short, easy walks at
            the stops. It also picks up in Waikīkī only; private tours also pick up at Ko Olina and Turtle Bay. Only have a
            morning? See the <TextLink href="/half-day-itinerary">half-day tour</TextLink>, or the{" "}
            <TextLink href="/private-itinerary">private tours</TextLink>.
          </p>
        </InfoSection>

        {QA.map((f) => (
          <InfoSection key={f.q} heading={f.q}>
            <p>{f.a}</p>
          </InfoSection>
        ))}

        <p className="max-w-3xl mx-auto text-sm text-sand-400/70">
          Full policy: <TextLink href="/cancellation">Cancellation Policy</TextLink>. Meet the owners:{" "}
          <TextLink href="/about">About Summit Oahu</TextLink>. Hotel list:{" "}
          <TextLink href="/pickup-locations">pickup locations</TextLink>.
        </p>

        <BookCta
          href="/book?tour=small-group"
          label="Book Your Seat"
          note="All prices include Hawai&#699;i GET. Food and drinks not included."
        />
      </div>

      <Footer hideCta />
    </main>
  );
}
