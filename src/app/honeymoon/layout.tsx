import { pageMeta } from "@/lib/pageMeta";

export const metadata = pageMeta({
  path: "/honeymoon",
  locale: "tr_TR",
  languages: { en: "/turkish-speaking-tour-guide-oahu", tr: "/honeymoon" },
  title: "Türkçe Rehberli Oahu Turları ve Balayı Paketleri",
  description:
    "Oahu'da Türkçe rehberli özel ada turları ve balayı paketleri. Rehberiniz Nikki, Waikiki, Ko Olina ve Turtle Bay'den alış. Turkish-language private circle island tours and honeymoon packages on Oahu, Hawaii.",
});

export default function HoneymoonLayout({ children }: { children: React.ReactNode }) {
  return children;
}
