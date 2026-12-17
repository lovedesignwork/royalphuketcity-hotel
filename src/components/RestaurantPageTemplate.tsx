import ServerCopy from "@/components/i18n/ServerCopy";
import Image from "next/image";
import ImageGallery from "@/components/ImageGallery";
import LocaleLink from "@/components/i18n/LocaleLink";
import type { Locale } from "@/lib/i18n/config";
import { getDiningVenueCopy } from "@/lib/i18n/dining-copy";
import { getLocalizedRestaurants } from "@/lib/i18n/localized-data";
import { RestaurantDetail } from "@/lib/restaurant-data";
import { RestaurantJsonLd } from "@/components/JsonLd";
import { localizeHref } from "@/lib/i18n/path";

interface RestaurantPageTemplateProps {
  restaurant: RestaurantDetail;
  locale?: Locale;
}

export default function RestaurantPageTemplate({
  restaurant,
  locale = "en",
}: RestaurantPageTemplateProps) {
  const t = getDiningVenueCopy(locale);
  const isTwist = restaurant.slug === "twist-rooftop-restaurant-bar";
  const venueSite = isTwist ? "https://twistphuket.com" : "https://yanlongphuket.com";
  const phoneHref = restaurant.phone
    ? `tel:${restaurant.phone.replace(/\s*(?:ext\.?|extension|x)\s*(\d+)$/i, ";ext=$1").replace(/[\s()-]/g, "")}`
    : undefined;
  const otherRestaurants = getLocalizedRestaurants(locale).filter(
    (r) => r.slug !== restaurant.slug
  );

  return (
    <ServerCopy><>
      <RestaurantJsonLd
        name={restaurant.name}
        description={restaurant.description[0]}
        cuisine={restaurant.cuisine}
        url={localizeHref(`/${restaurant.slug}`, locale)}
        image={restaurant.images[0].src}
        telephone={restaurant.phone}
      />
      {/* Hero Image */}
      <section className="relative h-[70vh] min-h-[500px]">
        <Image
          src={restaurant.images[0].src}
          alt={restaurant.images[0].alt}
          fill
          priority
          className="object-cover"
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-black/30" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="container mx-auto px-6 min-w-0 text-center text-white [overflow-wrap:anywhere]">
            <span
              className="label-accent block mb-4"
              style={{ color: "#ffffff", textShadow: "0 2px 8px rgba(0,0,0,0.6), 0 4px 16px rgba(0,0,0,0.4)" }}
            >
              {t.cuisineSuffix
                ? `${restaurant.cuisine} ${t.cuisineSuffix}`
                : restaurant.cuisine}
            </span>
            <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl max-w-4xl mx-auto">
              {restaurant.name}
            </h1>
          </div>
        </div>
      </section>

      {/* Info Bar */}
      <section className="py-6 bg-[--color-surface] hairline-border-b">
        <div className="container mx-auto px-6">
          <div className="flex flex-wrap justify-center gap-8 md:gap-16 [overflow-wrap:anywhere]">
            <div className="text-center">
              <p className="label-accent text-[--color-text-secondary] mb-1">
                {t.location}
              </p>
              <p className="font-heading text-lg">{restaurant.floor}</p>
            </div>
            <div className="text-center">
              <p className="label-accent text-[--color-text-secondary] mb-1">
                {t.hours}
              </p>
              <p className="font-heading text-lg">{restaurant.hours}</p>
            </div>
            {restaurant.phone && (
              <div className="text-center">
                <p className="label-accent text-[--color-text-secondary] mb-1">
                  {t.reservations}
                </p>
                <a
                  href={phoneHref}
                  className="font-heading text-lg text-[--color-accent] hover:underline"
                >
                  {restaurant.phone}
                </a>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Description */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            <div>
              <h2 className="font-heading text-3xl mb-6">
                {locale === "th" ? (isTwist ? "บาร์ดาดฟ้าชมพระอาทิตย์ตกในเมืองภูเก็ต" : "ติ่มซำและห้องอาหารจีนส่วนตัวในภูเก็ต") : t.experience}
              </h2>
              <div className="space-y-4 text-[--color-text-secondary]">
                {restaurant.description.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                {locale === "th" && (
                  <nav aria-label="ข้อมูลเพิ่มเติมของห้องอาหาร" className="flex flex-wrap gap-x-6 gap-y-3 text-[#765f41] underline underline-offset-4">
                    <a href={`${venueSite}/th/menu`}>ดูเมนูและราคา</a>
                    {isTwist ? (
                      <a href={`${venueSite}/th/sunset`}>เลือกเวลาชมพระอาทิตย์ตก</a>
                    ) : (
                      <a href={`${venueSite}/th/rooms`}>ดูห้อง VIP และโต๊ะจีน</a>
                    )}
                    <LocaleLink href="/dining">ห้องอาหารในโรงแรม</LocaleLink>
                  </nav>
                )}
              </div>
            </div>
            <div>
              <h2 className="font-heading text-3xl mb-6">{t.highlights}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {restaurant.highlights.map((highlight) => (
                  <div
                    key={highlight}
                    className="flex items-center gap-3 p-4 bg-[--color-surface] hairline-border"
                  >
                    <svg
                      className="w-5 h-5 text-[--color-accent] flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                    <span className="text-sm">{highlight}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="py-20 md:py-28 bg-[--color-surface]">
        <div className="container mx-auto px-6">
          <h2 className="font-heading text-3xl text-center mb-12">{t.gallery}</h2>
          <ImageGallery images={restaurant.images} columns={4} />
        </div>
      </section>

      {/* Reservation CTA */}
      <section className="py-20 md:py-28 bg-[#8B7355]/10">
        <div className="container mx-auto px-6 text-center">
          <h2 className="font-heading text-3xl md:text-4xl mb-4">
            {t.reserveTitle}
          </h2>
          <p className="text-[--color-text-secondary] mb-8 max-w-xl mx-auto">
            {t.reserveDesc}
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            {restaurant.phone && (
              <a
                href={phoneHref}
                className="btn-outline"
              >
                {t.callToReserve}
              </a>
            )}
            <a
              href={locale === "th" ? `${venueSite}/th/reserve` : venueSite}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center font-medium tracking-[0.15em] uppercase transition-all duration-300 px-6 py-3 text-xs bg-[#1a1a1a] text-white hover:bg-black"
            >
              {locale === "th" ? "จองโต๊ะกับทางร้าน" : t.visitWebsite}
            </a>
          </div>
        </div>
      </section>

      {/* Other Restaurants */}
      <section className="py-20 md:py-28 bg-[--color-surface]">
        <div className="container mx-auto px-6">
          <h2 className="font-heading text-3xl text-center mb-12">
            {t.otherVenues}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {otherRestaurants.map((other) => (
              <LocaleLink
                key={other.slug}
                href={`/${other.slug}`}
                className="group relative aspect-[16/9] img-hover"
              >
                <Image
                  src={other.image}
                  alt={other.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="text-center text-white">
                    <h3 className="font-heading text-2xl md:text-3xl">
                      {other.name}
                    </h3>
                  </div>
                </div>
              </LocaleLink>
            ))}
          </div>
        </div>
      </section>
    </></ServerCopy>
  );
}
