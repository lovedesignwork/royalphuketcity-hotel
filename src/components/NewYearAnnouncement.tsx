import Image from "next/image";
import { ArrowRight } from "@phosphor-icons/react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { Locale } from "@/lib/i18n/config";

type EventCopy = {
  terms: string;
  dinner: string;
  adult: string;
  couple: string;
  child: string;
  earlyBird: string;
  party: string;
  admission: string;
  seating: string;
};

const copy: Record<Locale, EventCopy> = {
  en: {
    terms: "Dinner and the After Party are sold separately. All prices are net.",
    dinner: "Buffet Dinner",
    adult: "Adult · 1 complimentary glass of wine",
    couple: "Couple · 1 complimentary bottle of wine",
    child: "Child (ages 7–12)",
    earlyBird: "Early Bird applies only to children’s buffet tickets. Book and confirm by 24 December 2026 and start checkout before 23:45 Phuket time that day.",
    party: "After Party with DJ – Free Flow",
    admission: "Per person · No Early Bird discount",
    seating: "Choose your table for dinner. For the midnight countdown, After Party seating is first come, first served. Tables cannot be reserved.",
  },
  th: {
    terms: "บัตรอาหารค่ำและอาฟเตอร์ปาร์ตี้จำหน่ายแยกกัน ราคาทั้งหมดเป็นราคาสุทธิ",
    dinner: "บุฟเฟต์อาหารค่ำ",
    adult: "ผู้ใหญ่ · รับไวน์ฟรี 1 แก้ว",
    couple: "ราคาต่อคู่ · รับไวน์ฟรี 1 ขวด",
    child: "เด็ก (อายุ 7–12 ปี)",
    earlyBird: "ส่วนลดจองล่วงหน้าเฉพาะบัตรบุฟเฟต์เด็ก จองและยืนยันภายในวันที่ 24 ธันวาคม 2026 โดยเริ่มชำระเงินก่อน 23:45 น. ตามเวลาภูเก็ตในวันนั้น",
    party: "อาฟเตอร์ปาร์ตี้พร้อมดีเจและเครื่องดื่มไม่อั้น",
    admission: "ต่อท่าน · ไม่มีส่วนลดจองล่วงหน้า",
    seating: "เลือกโต๊ะสำหรับมื้อค่ำได้ ที่นั่งสำหรับอาฟเตอร์ปาร์ตี้เคานต์ดาวน์ถึงเที่ยงคืนให้บริการตามลำดับการมาถึง ไม่รับจองโต๊ะล่วงหน้า",
  },
  ru: {
    terms: "Билеты на ужин и вечеринку продаются отдельно. Все цены окончательные.",
    dinner: "Ужин «шведский стол»",
    adult: "Взрослый · Бокал вина в подарок",
    couple: "За пару · Бутылка вина в подарок",
    child: "Ребёнок (7–12 лет)",
    earlyBird: "Скидка за раннее бронирование действует только на детские билеты на ужин. Забронируйте и подтвердите заказ до 24 декабря 2026 года включительно. Начните оплату до 23:45 по времени Пхукета в этот день.",
    party: "Вечеринка с диджеем и безлимитными напитками",
    admission: "За человека · Без скидки за раннее бронирование",
    seating: "Выберите столик на ужин. На вечеринке с обратным отсчётом до полуночи места занимают в порядке прихода, бронировать столики нельзя.",
  },
  ar: {
    terms: "تُباع تذاكر العشاء والحفلة بشكل منفصل. جميع الأسعار صافية.",
    dinner: "بوفيه العشاء",
    adult: "للبالغ · كأس نبيذ مجاني",
    couple: "لشخصين · زجاجة نبيذ مجانية",
    child: "للطفل (7–12 سنة)",
    earlyBird: "خصم الحجز المبكر لتذاكر بوفيه الأطفال فقط. احجز وأكّد بحلول 24 ديسمبر 2026 وابدأ الدفع قبل الساعة 23:45 بتوقيت بوكيت في ذلك اليوم.",
    party: "حفلة مع دي جي ومشروبات بلا حدود",
    admission: "للشخص · لا يشملها خصم الحجز المبكر",
    seating: "اختر طاولتك للعشاء. في حفلة العد التنازلي حتى منتصف الليل، تتوفر المقاعد حسب أسبقية الوصول ولا يمكن حجز الطاولات.",
  },
  hi: {
    terms: "डिनर और आफ़्टर-पार्टी के टिकट अलग-अलग बिकते हैं। सभी कीमतें अंतिम हैं।",
    dinner: "बुफ़े डिनर",
    adult: "प्रति वयस्क · वाइन का 1 गिलास मुफ़्त",
    couple: "प्रति जोड़ा · वाइन की 1 बोतल मुफ़्त",
    child: "प्रति बच्चा (7–12 वर्ष)",
    earlyBird: "अर्ली बर्ड छूट केवल बच्चों के बुफ़े टिकटों पर है। 24 दिसंबर 2026 तक बुकिंग की पुष्टि करें और उस दिन फुकेत के समय के अनुसार 23:45 से पहले भुगतान प्रक्रिया शुरू करें।",
    party: "डीजे और असीमित पेय के साथ आफ़्टर-पार्टी",
    admission: "प्रति व्यक्ति · अर्ली बर्ड छूट नहीं है",
    seating: "डिनर के लिए अपनी टेबल चुनें। आधी रात के काउंटडाउन की पार्टी में सीटें पहले आओ, पहले पाओ के आधार पर मिलती हैं। टेबल आरक्षित नहीं की जा सकती।",
  },
  ja: {
    terms: "ディナーとアフターパーティーのチケットは別売りです。料金はすべて税・サービス料込みです。",
    dinner: "ディナービュッフェ",
    adult: "大人1名 · グラスワイン1杯付き",
    couple: "ペア料金 · ワイン1本付き",
    child: "お子様1名（7〜12歳）",
    earlyBird: "早割はお子様のビュッフェチケットのみ対象です。2026年12月24日までに予約を確定し、同日23:45（プーケット時間）より前に決済手続きを開始してください。",
    party: "DJアフターパーティー・飲み放題付き",
    admission: "1名あたり · 早割対象外",
    seating: "ディナーはテーブルをお選びいただけます。深夜0時までのカウントダウンパーティーは先着順の自由席で、テーブルの予約はできません。",
  },
  ko: {
    terms: "저녁 식사와 애프터파티 티켓은 별도 판매합니다. 모든 가격은 최종 금액입니다.",
    dinner: "저녁 뷔페",
    adult: "성인 1인 · 와인 1잔 무료",
    couple: "커플 2인 · 와인 1병 무료",
    child: "어린이 1인 (7~12세)",
    earlyBird: "얼리버드 할인은 어린이 뷔페 티켓에만 적용됩니다. 2026년 12월 24일까지 예약을 확정하고 당일 푸껫 시간 23:45 전에 결제를 시작하세요.",
    party: "DJ 애프터파티 · 음료 무제한",
    admission: "1인당 · 얼리버드 할인 제외",
    seating: "저녁 식사 테이블을 선택하세요. 자정 카운트다운 파티 좌석은 선착순이며 테이블을 예약할 수 없습니다.",
  },
  zh: {
    terms: "晚餐和派对门票分开出售，所有价格均为净价。",
    dinner: "自助晚餐",
    adult: "每位成人 · 赠送一杯葡萄酒",
    couple: "双人套餐 · 赠送一瓶葡萄酒",
    child: "每位儿童（7至12岁）",
    earlyBird: "早鸟优惠仅适用于儿童自助晚餐票。请于2026年12月24日或之前完成预订并确认，最迟须在当天普吉时间23:45前开始结账。",
    party: "DJ 跨年派对 · 饮品畅饮",
    admission: "每人 · 无早鸟优惠",
    seating: "晚餐可选桌。午夜倒计时派对座位先到先得，不接受订桌。",
  },
};

export default function NewYearAnnouncement({ title, subtitle, href, buttonText, paired }: {
  title: string;
  subtitle?: string;
  href: string;
  buttonText: string;
  paired: boolean;
}) {
  const { locale } = useLocale();
  const text = copy[locale];
  const format = new Intl.NumberFormat(locale, { style: "currency", currency: "THB", maximumFractionDigits: 0 });
  const dinnerRates = [
    { label: text.adult, price: 2500 },
    { label: text.couple, price: 5000 },
    { label: text.child, price: 1500 },
  ];

  return (
    <article className={`grid min-w-0 items-center gap-y-6 bg-[#f6f3ed] [overflow-wrap:anywhere] ${paired ? "" : "min-[900px]:grid-cols-[1.15fr_1fr]"}`}>
      <figure className="min-w-0 bg-[#151224] text-white">
        <Image src="https://twistphuket.com/festive/nye-fireworks-hero.webp" alt=""
          width={2560} height={1360}
          sizes="(min-width: 1536px) 800px, (min-width: 900px) 54vw, 100vw"
          className="block h-auto w-full" />
        <figcaption className="border-t border-white/20 px-5 py-4 sm:px-8 sm:py-6">
          <p className="font-heading text-lg sm:text-2xl">TWIST Rooftop Restaurant &amp; Bar</p>
          <p className="mt-2 text-sm leading-relaxed text-white/85">{text.seating}</p>
        </figcaption>
      </figure>
      <div className={`min-w-0 px-5 pb-6 sm:px-8 sm:pb-8 ${paired ? "" : "min-[900px]:py-8 xl:px-12"}`}>
        {subtitle && <p className="mb-2 text-xs font-semibold tracking-wide text-accent">{subtitle}</p>}
        <h3 className="text-balance font-heading text-3xl leading-tight text-[#27221f] sm:text-4xl">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-[#534b44]">{text.terms}</p>

        <PackageHeading name={text.dinner} hours="17:30–22:00" />
        <dl>
          {dinnerRates.map(({ label, price }) => (
            <Rate key={label} label={label} amount={format.format(price)} />
          ))}
        </dl>
        <p className="mt-2 text-sm leading-relaxed text-[#534b44]">
          <strong className="text-accent">{format.format(1350)} (−10%)</strong>{" "}
          {text.earlyBird}
        </p>

        <PackageHeading name={text.party} hours="22:00–00:00" />
        <dl>
          <Rate label={text.admission} amount={format.format(1500)} />
        </dl>
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={buttonText + " · " + title}
          className="mt-5 inline-flex min-h-11 max-w-full items-center justify-center gap-4 bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          {buttonText}<ArrowRight aria-hidden="true" size={18} className="shrink-0 rtl:rotate-180" />
        </a>
      </div>
    </article>
  );
}

function PackageHeading({ name, hours }: { name: string; hours: string }) {
  return (
    <h4 className="mt-5 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[#b9aa95] pb-2">
      <span className="min-w-0 font-heading text-xl leading-tight">{name}</span>
      <span dir="ltr" className="text-sm font-semibold text-accent tabular-nums">{hours}</span>
    </h4>
  );
}

function Rate({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-b border-[#d9d1c4] py-2 text-sm">
      <dt className="min-w-0 flex-1 basis-32">{label}</dt>
      <dd className="font-semibold tabular-nums">{amount}</dd>
    </div>
  );
}
