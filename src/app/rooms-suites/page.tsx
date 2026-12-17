import { localizeMetadata } from "@/lib/i18n/metadata-copy";
import ServerCopy from "@/components/i18n/ServerCopy";
import { generatePageMetadata } from "@/lib/seo-utils";
import { Metadata } from "next";
import { HeroSection, SectionHeading, RoomCard } from "@/components";
import { getLocale } from "@/lib/i18n/get-locale";
import { getDictionary } from "@/lib/i18n/messages";
import { getLocalizedRooms } from "@/lib/i18n/localized-data";
import { localizeHref } from "@/lib/i18n/path";
import Link from "@/components/i18n/LocaleLink";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const path = localizeHref("/rooms-suites", locale);
  return localizeMetadata(generatePageMetadata({
    title: t.roomsPage.metaTitle,
    description: t.roomsPage.metaDesc,
    path,
    locale,
  }));
}

export default async function RoomsSuitesPage() {
  const locale = await getLocale();
  const t = getDictionary(locale);
  const rooms = getLocalizedRooms(locale);
  const amenityNames = t.roomsPage.amenities;
  return (
    <ServerCopy><>
      {/* Hero Section */}
      <HeroSection
        title={t.roomsPage.heroTitle}
        subtitle={t.roomsPage.heroSubtitle}
        description={t.roomsPage.heroDesc}
        image="/images/rooms/Executive suite01 _resize.jpg"
        height="medium"
      />

      {/* Rooms Listing */}
      <section className="py-20 md:py-28">
        <div className="container mx-auto px-6">
          <SectionHeading
            label={t.roomsPage.label}
            title={t.roomsPage.title}
            subtitle={t.roomsPage.subtitle}
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 lg:gap-12">
            {rooms.map((room) => (
              <RoomCard key={room.slug} {...room} />
            ))}
          </div>
          {locale === "th" && (
            <section aria-labelledby="town-stay" className="mt-12 border-t border-[--color-border] pt-10 [overflow-wrap:anywhere]">
              <h2 id="town-stay" className="font-heading text-3xl md:text-4xl mb-6">พักในภูเก็ตทาวน์ เดินทางอย่างไร</h2>
              <div className="grid gap-8 md:grid-cols-3 text-[--color-text-secondary] leading-relaxed">
                <div>
                  <h3 className="font-heading text-xl mb-2">ที่พักใกล้ถนนคนเดินภูเก็ต</h3>
                  <p>หากพักคืนวันอาทิตย์ เดินจากโรงแรมบนถนนพังงาไปถนนถลางเพื่อเที่ยวหลาดใหญ่ได้ วันอื่น ๆ แวะชมตึกชิโนโปรตุกีสและร้านกาแฟแถวซอยรมณีย์</p>
                </div>
                <div>
                  <h3 className="font-heading text-xl mb-2">โรงแรมใกล้ บขส. ภูเก็ต แห่งที่ 1</h3>
                  <p>โรงแรมอยู่ใกล้สถานีขนส่งผู้โดยสารภูเก็ตแห่งที่ 1 บนถนนพังงา ก่อนเดินทางให้ตรวจสอบหมายเลขสถานีบนตั๋ว เพราะ บขส. แห่งที่ 2 อยู่คนละจุด</p>
                </div>
                <div>
                  <h3 className="font-heading text-xl mb-2">ขับรถมาเอง จอดรถที่ไหน</h3>
                  <p>โรงแรมมีที่จอดรถในร่มและกลางแจ้งรวม 350 คัน พร้อมจุดชาร์จรถไฟฟ้า หากต้องการชาร์จรถ กรุณาสอบถามจุดที่ว่างกับแผนกต้อนรับเมื่อมาถึง</p>
                </div>
              </div>
              <nav aria-label="วางแผนเข้าพัก" className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-[#765f41] underline underline-offset-4">
                <Link href="/facilities">ดูสระว่ายน้ำ ฟิตเนส และสปา</Link>
                <Link href="/dining">ดูห้องอาหารของโรงแรม</Link>
              </nav>
            </section>
          )}
          {locale === "en" && (
            <nav aria-label="Plan your stay" className="mt-10 flex flex-wrap justify-center gap-x-8 gap-y-3 text-[#765f41]">
              <Link className="underline underline-offset-4 hover:text-black" href="/phuket-old-town-hotel">Staying near Phuket Old Town</Link>
              <Link className="underline underline-offset-4 hover:text-black" href="/family-hotel-phuket">Rooms for families</Link>
              <Link className="underline underline-offset-4 hover:text-black" href="/hotel-with-pool-phuket-town">Pool and children’s area</Link>
            </nav>
          )}
        </div>
      </section>

      {/* Room Amenities */}
      <section className="py-20 md:py-28 bg-[--color-surface]">
        <div className="container mx-auto px-6">
          <SectionHeading
            label={t.roomsPage.amenitiesLabel}
            title={t.roomsPage.amenitiesTitle}
            subtitle={t.roomsPage.amenitiesSubtitle}
          />

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-6 max-w-6xl mx-auto">
            {[
              {
                name: "Free High-Speed WiFi",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M8.288 15.038a5.25 5.25 0 017.424 0M5.106 11.856c3.807-3.808 9.98-3.808 13.788 0M1.924 8.674c5.565-5.565 14.587-5.565 20.152 0M12.53 18.22l-.53.53-.53-.53a.75.75 0 011.06 0z" />
                  </svg>
                ),
              },
              {
                name: "Smart TV",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 20.25h12m-7.5-3v3m3-3v3m-10.125-3h17.25c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125z" />
                  </svg>
                ),
              },
              {
                name: "Mini Bar",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5V18M15 7.5V18M3 16.811V8.69c0-.864.933-1.406 1.683-.977l7.108 4.061a1.125 1.125 0 010 1.954l-7.108 4.061A1.125 1.125 0 013 16.811z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19 14.5M14.25 3.104c.251.023.501.05.75.082M19 14.5l-1.5 4.5H6.5L5 14.5" />
                  </svg>
                ),
              },
              {
                name: "In-Room Safe",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                  </svg>
                ),
              },
              {
                name: "Coffee & Tea",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.362 5.214A8.252 8.252 0 0112 21 8.25 8.25 0 016.038 7.048 8.287 8.287 0 009 9.6a8.983 8.983 0 013-5.386 8.983 8.983 0 013.362 1z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 18a3.75 3.75 0 00.495-7.467 5.99 5.99 0 00-1.925 3.546 5.974 5.974 0 01-2.133-1A3.75 3.75 0 0012 18z" />
                  </svg>
                ),
              },
              {
                name: "Bathrobes & Slippers",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                  </svg>
                ),
              },
              {
                name: "Rain Shower",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                  </svg>
                ),
              },
              {
                name: "Premium Toiletries",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
                  </svg>
                ),
              },
              {
                name: "Work Desk",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z" />
                  </svg>
                ),
              },
              {
                name: "Air Conditioning",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2m0 14v2M5.636 5.636l1.414 1.414m9.9 9.9l1.414 1.414M3 12h2m14 0h2M5.636 18.364l1.414-1.414m9.9-9.9l1.414-1.414" />
                    <circle cx="12" cy="12" r="3" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ),
              },
              {
                name: "Room Service",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v1m0 0a7 7 0 017 7H5a7 7 0 017-7zM5 11h14M4 11h16v1a1 1 0 01-1 1H5a1 1 0 01-1-1v-1zM8 15v4m8-4v4M3 19h18" />
                  </svg>
                ),
              },
              {
                name: "Daily Housekeeping",
                icon: (
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z" />
                  </svg>
                ),
              },
            ].map((amenity, index) => (
              <div
                key={amenityNames[index] || amenity.name}
                className="group flex flex-col items-center text-center p-6 bg-white border border-gray-100 hover:border-[--color-accent]/30 hover:shadow-lg transition-all duration-300"
              >
                <div className="text-[--color-accent] mb-4 group-hover:scale-110 transition-transform duration-300">
                  {amenity.icon}
                </div>
                <span className="text-sm font-medium text-gray-700 leading-tight">{amenityNames[index] || amenity.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </></ServerCopy>
  );
}
