import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import JsonLd, { pageToursSchema } from "@/components/JsonLd";
import { BookCta, BulletList, InfoSection, PageHeader, TextLink } from "@/components/InfoPage";
import { pageMeta } from "@/lib/pageMeta";
import { faqAnswer, faqEntry } from "@/lib/faq";
import { SITE } from "@/lib/site";

export const metadata = pageMeta({
  path: "/about",
  title: "About Summit Oahu: Owner-Guided Oahu Tours from Waikiki",
  description:
    "Summit Oahu is a licensed tour company in Honolulu owned by husband and wife Trey and Nikki, who currently guide every tour themselves. Tours are guided in English, with private tours available in Turkish.",
});

export default function AboutPage() {
  const different = faqEntry("How is Summit Oahu different");
  return (
    <main className="bg-palm-950">
      <JsonLd data={pageToursSchema({ name: "About", path: "/about" }, [])} />
      <Navbar />

      <div className="section-padding !pb-12 pt-32 md:pt-40 bg-palm-950 space-y-14">
        <PageHeader label="Who We Are" title="About Summit Oahu">
          <p>{faqAnswer("Who are the guides")}</p>
        </PageHeader>

        <InfoSection heading="The guides">
          <p>
            Trey also guided safaris in Africa, and Nikki guided for years in Türkiye. Nikki guides private tours in
            Turkish (Türkçe); see the{" "}
            <TextLink href="/turkish-speaking-tour-guide-oahu">Turkish-speaking tour guide page</TextLink>.
          </p>
        </InfoSection>

        <InfoSection heading={different.q}>
          <p>{different.a}</p>
        </InfoSection>

        <InfoSection heading="Our vehicles">
          <BulletList
            items={[
              "A 14-passenger van for the small-group circle island tour and for private groups of up to 13. It seats 14, but we only ever sell 13 seats so nobody rides wall-to-wall.",
              "A Mercedes-Benz GLC 300 for the half-day tour (never more than 3 guests) and for private tours of 1–4 guests.",
            ]}
          />
        </InfoSection>

        <InfoSection heading="Licensed and insured">
          <p>{faqAnswer("Is Summit Oahu licensed")}</p>
        </InfoSection>

        <InfoSection heading="About the reviews on this site">
          <p>
            Many of the <TextLink href="/testimonials">reviews</TextLink> were written about Trey and Nikki while they guided
            for other tour companies prior to founding Summit Oahu. They&apos;re shared here because the guide, not the
            company, is who guests are raving about. Some reviews use a different first name for Nikki; they are about her.
          </p>
        </InfoSection>

        <InfoSection heading="Contact">
          <p>
            Based in {SITE.city}, Oahu, Hawaii. Call or text {SITE.phoneDisplay}, or email{" "}
            <a href={`mailto:${SITE.email}`} className="text-gold-400 underline underline-offset-4 hover:text-gold-300">
              {SITE.email}
            </a>
            . Legal name: {SITE.legalName}.
          </p>
          <p>
            Our tours: <TextLink href="/circle-island-tour">small-group circle island tour</TextLink>,{" "}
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
