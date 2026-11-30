import { pageMeta } from "@/lib/pageMeta";

export const metadata = pageMeta({
  path: "/testimonials",
  title: "Guest Reviews",
  description:
    "Five-star reviews from guests who circled Oahu with our guides Trey and Nikki, many written while they guided for other tour companies, before they founded Summit Oahu.",
});

export default function TestimonialsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
