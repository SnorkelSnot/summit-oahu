import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Small building blocks shared by the standalone information pages
 * (circle-island-tour, turkish-speaking-tour-guide-oahu, pickup-locations,
 * about). Same palette and markup as the half-day page's facts grid.
 */

export function PageHeader({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <header className="text-center max-w-3xl mx-auto">
      <span className="label-sm text-gold-400">{label}</span>
      <h1 className="heading-lg text-sand-50 mt-3 mb-5">{title}</h1>
      {children && <div className="body-lg text-sand-300/80">{children}</div>}
    </header>
  );
}

export function FactGrid({ facts }: { facts: [string, string][] }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-left">
      {facts.map(([k, v]) => (
        <div key={k} className="rounded-xl border border-palm-800/60 bg-palm-900/40 p-4">
          <div className="text-[11px] uppercase tracking-wider text-gold-400/80">{k}</div>
          <div className="text-sand-50 text-sm font-semibold mt-1">{v}</div>
        </div>
      ))}
    </div>
  );
}

export function InfoSection({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="max-w-3xl mx-auto">
      <h2 className="heading-md text-sand-50 mb-4">{heading}</h2>
      <div className="space-y-4 text-sand-300/80 leading-relaxed">{children}</div>
    </section>
  );
}

export function BulletList({ items }: { items: ReactNode[] }) {
  return (
    <ul className="space-y-2">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <span className="text-gold-400 mt-1 shrink-0" aria-hidden="true">
            &bull;
          </span>
          <span>{it}</span>
        </li>
      ))}
    </ul>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-gold-400 underline underline-offset-4 hover:text-gold-300">
      {children}
    </Link>
  );
}

export function BookCta({ href, label, note }: { href: string; label: string; note?: ReactNode }) {
  return (
    <div className="max-w-3xl mx-auto text-center">
      <Link href={href} className="btn-gold text-base px-12 py-5">
        {label}
      </Link>
      {note && <p className="text-sand-400/60 text-xs mt-4">{note}</p>}
    </div>
  );
}
