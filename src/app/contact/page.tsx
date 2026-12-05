import { localizeMetadata } from "@/lib/i18n/metadata-copy";
import ServerCopy from "@/components/i18n/ServerCopy";
import { getPageAlternates } from "@/lib/seo-utils";
import { Metadata } from "next";
import { HeroSection, SectionHeading } from "@/components";
import ContactForm from "@/components/ContactForm";
import { HOTEL_INFO, EXTERNAL_LINKS, SITE_CONFIG } from "@/lib/constants";
import { getLocale } from "@/lib/i18n/get-locale";
import { getDictionary } from "@/lib/i18n/messages";
import { localizeHref } from "@/lib/i18n/path";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return localizeMetadata({
  title: t.contactPage.metaTitle,
  description: t.contactPage.metaDesc,
  alternates: getPageAlternates("/contact", locale),
  openGraph: {
    title: `${t.contactPage.metaTitle} | ${locale === "th" ? "โรงแรมรอยัล ภูเก็ต ซิตี้" : "Royal Phuket City Hotel"}`,
    description: t.contactPage.metaDesc,
    url: `${SITE_CONFIG.url}${localizeHref("/contact", locale)}`,
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: "/images/og-image.jpg",
        alt: "Contact Royal Phuket City Hotel",
      },
    ],
    locale: locale === "th" ? "th_TH" : "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: t.contactPage.metaTitle,
    description: t.contactPage.metaDesc,
    images: ["/images/og-image.jpg"],
  },
  });
}

export default async function ContactPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  return (
    <ServerCopy><>
      {/* Hero Section */}
      <HeroSection
        title={t.contactPage.heroTitle}
        subtitle={t.contactPage.heroSubtitle}
        description={t.contactPage.heroDesc}
        image="/images/HOTEL WEBSITE/RPC-Main-Image.jpg"
        height="medium"
      />

      {/* Contact Info + Form */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 lg:gap-20">
            {/* Contact Information */}
            <div className="lg:col-span-1">
              <SectionHeading
                label={t.contactPage.label}
                title={t.contactPage.title}
                align="left"
              />

              <div className="space-y-8">
                {/* Address */}
                <div className="flex gap-4">
                  <div className="w-12 h-12 flex items-center justify-center bg-[--color-surface] flex-shrink-0">
                    <svg
                      className="w-6 h-6 text-[--color-accent]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                      />
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">{t.contactPage.address}</h3>
                    <p className="text-sm text-[--color-text-secondary]">
                      {t.contactPage.hotelAddress}
                    </p>
                    <a
                      href={EXTERNAL_LINKS.googleMaps}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-[--color-accent] hover:underline inline-flex items-center gap-1 mt-2"
                    >
                      {t.contactPage.viewMaps}
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                        />
                      </svg>
                    </a>
                  </div>
                </div>

                {/* Phone */}
                <div className="flex gap-4">
                  <div className="w-12 h-12 flex items-center justify-center bg-[--color-surface] flex-shrink-0">
                    <svg
                      className="w-6 h-6 text-[--color-accent]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">{t.contactPage.phone}</h3>
                    <a
                      href={`tel:${HOTEL_INFO.phone.replace(/\s/g, "")}`}
                      className="text-sm text-[--color-text-secondary] hover:text-[--color-accent]"
                    >
                      {HOTEL_INFO.phone}
                    </a>
                  </div>
                </div>

                {/* Email */}
                <div className="flex gap-4">
                  <div className="w-12 h-12 flex items-center justify-center bg-[--color-surface] flex-shrink-0">
                    <svg
                      className="w-6 h-6 text-[--color-accent]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">{t.contactPage.email}</h3>
                    <a
                      href={`mailto:${HOTEL_INFO.email}`}
                      className="text-sm text-[--color-text-secondary] hover:text-[--color-accent]"
                    >
                      {HOTEL_INFO.email}
                    </a>
                  </div>
                </div>

                {/* Check-in/out */}
                <div className="flex gap-4">
                  <div className="w-12 h-12 flex items-center justify-center bg-[--color-surface] flex-shrink-0">
                    <svg
                      className="w-6 h-6 text-[--color-accent]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-medium mb-1">{t.contactPage.checkInOut}</h3>
                    <p className="text-sm text-[--color-text-secondary]">
                      {t.contactPage.checkIn}: {t.contactPage.checkInTime}
                    </p>
                    <p className="text-sm text-[--color-text-secondary]">
                      {t.contactPage.checkOut}: {t.contactPage.checkOutTime}
                    </p>
                  </div>
                </div>

                {/* Social Links */}
                <div className="pt-6 hairline-border-t">
                  <h3 className="font-medium mb-4">{t.contactPage.followUs}</h3>
                  <div className="flex gap-4">
                    <a
                      href={EXTERNAL_LINKS.facebook}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 flex items-center justify-center hairline-border text-[--color-text-secondary] hover:text-[--color-accent] hover:border-[--color-accent] transition-colors"
                      aria-label="Facebook"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M18.77 7.46H14.5v-1.9c0-.9.6-1.1 1-1.1h3V.5h-4.33C10.24.5 9.5 3.44 9.5 5.32v2.15h-3v4h3v12h5v-12h3.85l.42-4z" />
                      </svg>
                    </a>
                    <a
                      href={EXTERNAL_LINKS.instagram}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 flex items-center justify-center hairline-border text-[--color-text-secondary] hover:text-[--color-accent] hover:border-[--color-accent] transition-colors"
                      aria-label="Instagram"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                      </svg>
                    </a>
                    <a
                      href={EXTERNAL_LINKS.tripadvisor}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-10 h-10 flex items-center justify-center hairline-border text-[--color-text-secondary] hover:text-[--color-accent] hover:border-[--color-accent] transition-colors"
                      aria-label="TripAdvisor"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z" />
                      </svg>
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Contact Form */}
            <div className="lg:col-span-2">
              <div className="relative bg-white border border-[#8B7355]/30 p-6 sm:p-10 md:p-12">
                {/* Decorative outer corners */}
                <div className="absolute top-0 left-0 w-12 h-12 border-t-2 border-l-2 border-[#8B7355]" />
                <div className="absolute top-0 right-0 w-12 h-12 border-t-2 border-r-2 border-[#8B7355]" />
                <div className="absolute bottom-0 left-0 w-12 h-12 border-b-2 border-l-2 border-[#8B7355]" />
                <div className="absolute bottom-0 right-0 w-12 h-12 border-b-2 border-r-2 border-[#8B7355]" />
                {/* Inner accent corners */}
                <div className="absolute top-2.5 left-2.5 w-6 h-6 border-t border-l border-[#8B7355]/40" />
                <div className="absolute top-2.5 right-2.5 w-6 h-6 border-t border-r border-[#8B7355]/40" />
                <div className="absolute bottom-2.5 left-2.5 w-6 h-6 border-b border-l border-[#8B7355]/40" />
                <div className="absolute bottom-2.5 right-2.5 w-6 h-6 border-b border-r border-[#8B7355]/40" />

                {/* Heading */}
                <div className="mb-8 text-center">
                  <p className="text-[#8B7355] text-xs tracking-[0.3em] uppercase mb-3">
                    {t.contactPage.sendMessage}
                  </p>
                  <h2 className="font-heading text-2xl md:text-3xl text-[--color-text-primary] mb-3">
                    {t.contactPage.howCanWeHelp}
                  </h2>
                  <div className="w-12 h-px bg-[#8B7355] mx-auto" />
                </div>

                <ContactForm />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Map */}
      <section className="h-[400px] md:h-[500px] relative">
        <iframe
          src="https://maps.google.com/maps?q=Royal+Phuket+City+Hotel,+154+Phang-Nga+Road,+Phuket&t=&z=16&ie=UTF8&iwloc=&output=embed"
          width="100%"
          height="100%"
          style={{ border: 0 }}
          allowFullScreen
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          title={t.contactPage.mapTitle}
        />
      </section>
    </></ServerCopy>
  );
}
