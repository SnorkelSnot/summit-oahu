import type { Metadata } from "next";
import { SITE } from "@/lib/site";

const OG_IMAGE = { url: "/images/og-image.jpg", alt: "Summit Oahu circle island tour" };

/**
 * Complete per-page metadata: title, description, canonical, Open Graph and
 * Twitter all agree. Next replaces (does not merge) the root `openGraph` and
 * `twitter` objects, so every public page except "/" goes through this helper;
 * otherwise a page inherits the homepage's og:url and og:title.
 * `languages` adds hreflang alternates (a map of language tag to path).
 */
export function pageMeta(o: {
  title: string;
  description: string;
  path: string;
  locale?: string;
  languages?: Record<string, string>;
}): Metadata {
  const full = `${o.title} | ${SITE.name}`;
  return {
    title: o.title,
    description: o.description,
    alternates: {
      canonical: o.path,
      ...(o.languages ? { languages: o.languages } : {}),
    },
    openGraph: {
      title: full,
      description: o.description,
      url: o.path,
      siteName: SITE.name,
      locale: o.locale ?? "en_US",
      type: "website",
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: full,
      description: o.description,
      images: [OG_IMAGE.url],
    },
  };
}
