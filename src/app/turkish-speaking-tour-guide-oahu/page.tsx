import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd, { TRIPS, pageToursSchema } from "@/components/JsonLd";
import { BookCta, BulletList, FactGrid, InfoSection, PageHeader, TextLink } from "@/components/InfoPage";
import { pageMeta } from "@/lib/pageMeta";
import { FULL_DAY_DURATION, ITINERARY_STOPS, TOURS } from "@/lib/site";
import { faqAnswer } from "@/lib/faq";
import { PRIVATE_MERCEDES_PRICE, PRIVATE_VAN_PRICE } from "@/lib/tours";

const money = (n: number) => `$${n.toLocaleString("en-US")}`;

export const metadata = pageMeta({
  path: "/turkish-speaking-tour-guide-oahu",
  languages: { en: "/turkish-speaking-tour-guide-oahu", tr: "/honeymoon" },
  title: "Turkish-Speaking Tour Guide on Oahu, Hawaii",
  description: `Nikki guides private circle island tours of Oahu in Turkish (Türkçe), which is rare on Oahu. Mercedes GLC 300 for 1–4 guests, ${money(PRIVATE_MERCEDES_PRICE)} per tour, or a passenger van for up to 13 guests, ${money(PRIVATE_VAN_PRICE)} per tour, tax included. Pickup in Waikiki, Ko Olina or Turtle Bay.`,
});

export default function TurkishGuidePage() {
  return (
    <main className="bg-palm-950">
      <JsonLd
        data={pageToursSchema({ name: "Turkish-Speaking Tour Guide on Oahu", path: "/turkish-speaking-tour-guide-oahu" }, [
          TRIPS.privateMercedes(),
          TRIPS.privateVan(),
        ])}
      />
      <Navbar />

      <div className="section-padding !pb-12 pt-32 md:pt-40 bg-palm-950">
        <PageHeader label="Türkçe rehberli · Guided in Turkish" title="Turkish-Speaking Tour Guide on Oahu, Hawaii">
          <p>
            Nikki guides private circle island tours of Oahu in Turkish (Türkçe), which is rare on Oahu. Turkish tours are
            private tours: a Mercedes or a van just for your group, on your schedule.
          </p>
        </PageHeader>
        <div className="max-w-4xl mx-auto mt-10">
          <FactGrid
            facts={[
              ["Guide", "Nikki, in Turkish (Türkçe)"],
              ["Mercedes GLC 300", `1–4 guests · ${money(PRIVATE_MERCEDES_PRICE)} per tour`],
              ["Passenger van", `Up to 13 guests · ${money(PRIVATE_VAN_PRICE)} per tour`],
              ["Pickup", "Waikīkī, Ko Olina or Turtle Bay"],
            ]}
          />
        </div>
      </div>

      <div className="section-padding !pt-8 bg-palm-950 space-y-14">
        <InfoSection heading="The only one, as far as we know">
          <p>
            As far as we know, it&apos;s the only circle island tour on Oahu that can be guided in Turkish. You choose the
            departure time, and the tour takes {FULL_DAY_DURATION}.
          </p>
          <p>{TOURS.privateMercedes.description}</p>
        </InfoSection>

        <InfoSection heading="The route">
          <p>
            The default route is our full circle island route, and your private tour can be customized. After booking, we
            work with you to shape the day. The stops, in order (they may shift with weather and traffic):
          </p>
          <BulletList items={[...ITINERARY_STOPS]} />
          <p>
            More on the route and the two vehicles: <TextLink href="/private-itinerary">private tour itinerary</TextLink>.
          </p>
        </InfoSection>

        <InfoSection heading="Your guides">
          <p>{faqAnswer("Who are the guides")}</p>
          <p>
            Nikki guided for years in Türkiye. More about the owners: <TextLink href="/about">About Summit Oahu</TextLink>.
          </p>
        </InfoSection>

        <InfoSection heading="Price and policies">
          <p>
            The Mercedes GLC 300 tour is {money(PRIVATE_MERCEDES_PRICE)} for 1–4 guests and the passenger van tour is{" "}
            {money(PRIVATE_VAN_PRICE)} for up to 13 guests. Prices include Hawaii General Excise Tax. Food and drinks
            are not included. Private tours need 7 days&apos; notice for a full refund; see the{" "}
            <TextLink href="/cancellation">Cancellation Policy</TextLink>.
          </p>
        </InfoSection>

        <InfoSection heading="Türkçe sayfa">
          <p>
            Turkish page, which also covers honeymoon packages:{" "}
            <TextLink href="/honeymoon">Türkçe rehberli turlar ve balayı paketleri</TextLink>. Prefer to book in Turkish?{" "}
            <TextLink href="/book?tour=private&lang=tr">Türkçe rezervasyon</TextLink>.
          </p>
        </InfoSection>

        <BookCta
          href="/book?tour=private"
          label="Book a Private Tour"
          note="All prices include Hawai&#699;i GET. Food and drinks not included."
        />
      </div>

      <Footer hideCta />
    </main>
  );
}
