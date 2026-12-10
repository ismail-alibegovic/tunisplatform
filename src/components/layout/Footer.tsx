import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { brandConfig } from "@/config/brand";
import { LOCALE_REGISTRY, SUPPORTED_LOCALES } from "@/config/locales";
import { DEPARTURE_HUBS } from "@/config/navigation";

const FOOTER_EXPLORE_LINKS = [
  { label: "All Excursions", href: "/tours" },
  { label: "Sahara & Desert", href: "/sahara" },
  { label: "Experiences", href: "/experiences" },
  { label: "Build Your Trip", href: "/build-your-trip" },
  { label: "Private & Custom Quotes", href: "/build-your-trip" },
];

const FOOTER_COLLECTION_LINKS = [
  { label: "All Curated Collections", href: "/collections" },
  { label: "Monastir Coast & Heritage", href: "/destinations/monastir" },
  { label: "Cultural & Historical", href: "/tours?category=cultural-historical" },
  { label: "Mediterranean & Coastal", href: "/tours?category=mediterranean-coastal" },
  { label: "Family Excursions", href: "/tours?category=family" },
];

const FOOTER_SUPPORT_LINKS = [
  { label: "Manage My Bookings", href: "/booking/manage" },
  { label: "Saved Wishlist", href: "/saved" },
  { label: "All Departure Hubs", href: "/destinations" },
  { label: "About & Operations", href: "/about" },
  { label: "Contact Concierge", href: "/contact" },
];

export function Footer() {
  return (
    <footer className="border-t border-sand bg-charcoal text-ivory no-print">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand & Transparency Column */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-block">
              <BrandLogo variant="horizontal" tone="light" />
            </Link>
            <p className="text-sm text-ivory/80 leading-relaxed max-w-sm">
              {brandConfig.tagline}. Direct local departures from Monastir,
              Tunis, Hammamet, Mahdia, Sousse, and Port El Kantaoui.
            </p>
            <div className="rounded-[3px] border border-sand/25 bg-ivory/5 p-3.5 text-xs text-ivory/75 leading-relaxed space-y-1.5">
              <p>{brandConfig.workingBrandNote}</p>
              <p className="text-sand/90">{brandConfig.demoDisclaimer}</p>
            </div>
          </div>

          {/* Route Groups */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sand">
                Explore
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm">
                {FOOTER_EXPLORE_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ivory/80 transition-colors hover:text-sand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sand">
                Departure Hubs
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm">
                {DEPARTURE_HUBS.map((hub) => (
                  <li key={hub.slug}>
                    <Link
                      href={`/destinations/${hub.slug}`}
                      className="text-ivory/80 transition-colors hover:text-sand"
                    >
                      From {hub.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sand">
                Collections
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm">
                {FOOTER_COLLECTION_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ivory/80 transition-colors hover:text-sand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-sand">
                Support & Booking
              </h2>
              <ul className="mt-3.5 space-y-2 text-sm">
                {FOOTER_SUPPORT_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-ivory/80 transition-colors hover:text-sand"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-4 pt-3 border-t border-sand/20 text-xs text-ivory/70 space-y-1">
                <p className="font-mono">{brandConfig.supportPhone}</p>
                <p>{brandConfig.supportEmail}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Language Roadmap & Legal Bar */}
        <div className="mt-12 flex flex-col gap-5 border-t border-sand/25 pt-7 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-sand mr-1">
              Languages:
            </span>
            {SUPPORTED_LOCALES.map((code) => {
              const locale = LOCALE_REGISTRY[code];
              return (
                <span
                  key={code}
                  title={
                    locale.enabled
                      ? `${locale.englishName} (Active)`
                      : `${locale.englishName} — coming soon`
                  }
                  className={
                    locale.enabled
                      ? "inline-flex items-center gap-1.5 rounded-[2px] border border-sand/60 bg-ivory/15 px-2.5 py-1 text-[11px] font-semibold text-ivory"
                      : "inline-flex items-center gap-1.5 rounded-[2px] border border-sand/20 bg-transparent px-2.5 py-1 text-[11px] text-ivory/55"
                  }
                >
                  <span>{locale.shortLabel}</span>
                  <span>{locale.nativeName}</span>
                  <span className="text-[10px] opacity-80">
                    {locale.enabled ? "· Active" : "· Coming soon"}
                  </span>
                </span>
              );
            })}
          </div>

          <p className="text-xs text-ivory/65">
            © {new Date().getFullYear()} {brandConfig.legalName}. All rights
            reserved. Preview environment (`noindex`).
          </p>
        </div>
      </div>
    </footer>
  );
}
