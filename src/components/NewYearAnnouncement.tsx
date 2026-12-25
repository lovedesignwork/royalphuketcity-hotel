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
    party: "After Party with DJ – Free Flow",
    admission: "Per person",
    seating: "Choose your table for dinner. For the midnight countdown, After Party seating is first come, first served. Tables cannot be reserved.",
  },
  th: {
    terms: "บัตรอาหารค่ำและอาฟเตอร์ปาร์ตี้จำหน่ายแยกกัน ราคาทั้งหมดเป็นราคาสุทธิ",
    dinner: "บุฟเฟต์อาหารค่ำ",
    adult: "ผู้ใหญ่ · รับไวน์ฟรี 1 แก้ว",
    couple: "ราคาต่อคู่ · รับไวน์ฟรี 1 ขวด",
    child: "เด็ก (อายุ 7–12 ปี)",
    party: "อาฟเตอร์ปาร์ตี้พร้อมดีเจและเครื่องดื่มไม่อั้น",
    admission: "ต่อท่าน",
    seating: "เลือกโต๊ะสำหรับมื้อค่ำได้ ที่นั่งสำหรับอาฟเตอร์ปาร์ตี้เคานต์ดาวน์ถึงเที่ยงคืนให้บริการตามลำดับการมาถึง ไม่รับจองโต๊ะล่วงหน้า",
  },
  ru: {
    terms: "Билеты на ужин и вечеринку продаются отдельно. Все цены окончательные.",
    dinner: "Ужин «шведский стол»",
    adult: "Взрослый · Бокал вина в подарок",
    couple: "За пару · Бутылка вина в подарок",
    child: "Ребёнок (7–12 лет)",
    party: "Вечеринка с диджеем и безлимитными напитками",
    admission: "За человека",
    seating: "Выберите столик на ужин. На вечеринке с обратным отсчётом до полуночи места занимают в порядке прихода, бронировать столики нельзя.",
  },
  ar: {
    terms: "تُباع تذاكر العشاء والحفلة بشكل منفصل. جميع الأسعار صافية.",
    dinner: "بوفيه العشاء",
    adult: "للبالغ · كأس نبيذ مجاني",
    couple: "لشخصين · زجاجة نبيذ مجانية",
    child: "للطفل (7–12 سنة)",
    party: "حفلة مع دي جي ومشروبات بلا حدود",
    admission: "للشخص",
    seating: "اختر طاولتك للعشاء. في حفلة العد التنازلي حتى منتصف الليل، تتوفر المقاعد حسب أسبقية الوصول ولا يمكن حجز الطاولات.",
  },
  hi: {
    terms: "डिनर और आफ़्टर-पार्टी के टिकट अलग-अलग बिकते हैं। सभी कीमतें अंतिम हैं।",
    dinner: "बुफ़े डिनर",
    adult: "प्रति वयस्क · वाइन का 1 गिलास मुफ़्त",
    couple: "प्रति जोड़ा · वाइन की 1 बोतल मुफ़्त",
    child: "प्रति बच्चा (7–12 वर्ष)",
    party: "डीजे और असीमित पेय के साथ आफ़्टर-पार्टी",
    admission: "प्रति व्यक्ति",
    seating: "डिनर के लिए अपनी टेबल चुनें। आधी रात के काउंटडाउन की पार्टी में सीटें पहले आओ, पहले पाओ के आधार पर मिलती हैं। टेबल आरक्षित नहीं की जा सकती।",
  },
  ja: {
    terms: "ディナーとアフターパーティーのチケットは別売りです。料金はすべて税・サービス料込みです。",
    dinner: "ディナービュッフェ",
    adult: "大人1名 · グラスワイン1杯付き",
    couple: "ペア料金 · ワイン1本付き",
    child: "お子様1名（7〜12歳）",
    party: "DJアフターパーティー・飲み放題付き",
    admission: "1名あたり",
    seating: "ディナーはテーブルをお選びいただけます。深夜0時までのカウントダウンパーティーは先着順の自由席で、テーブルの予約はできません。",
  },
  ko: {
    terms: "저녁 식사와 애프터파티 티켓은 별도 판매합니다. 모든 가격은 최종 금액입니다.",
    dinner: "저녁 뷔페",
    adult: "성인 1인 · 와인 1잔 무료",
    couple: "커플 2인 · 와인 1병 무료",
    child: "어린이 1인 (7~12세)",
    party: "DJ 애프터파티 · 음료 무제한",
    admission: "1인당",
    seating: "저녁 식사 테이블을 선택하세요. 자정 카운트다운 파티 좌석은 선착순이며 테이블을 예약할 수 없습니다.",
  },
  zh: {
    terms: "晚餐和派对门票分开出售，所有价格均为净价。",
    dinner: "自助晚餐",
    adult: "每位成人 · 赠送一杯葡萄酒",
    couple: "双人套餐 · 赠送一瓶葡萄酒",
    child: "每位儿童（7至12岁）",
    party: "DJ 跨年派对 · 饮品畅饮",
    admission: "每人",
    seating: "晚餐可选桌。午夜倒计时派对座位先到先得，不接受订桌。",
  },
};

export default function NewYearAnnouncement({ poster, title, subtitle, href, buttonText, paired }: {
  poster: string;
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
    <article className={`grid min-w-0 items-center gap-y-6 bg-[#f6f3ed] [overflow-wrap:anywhere] ${paired ? "" : "md:grid-cols-[min(40%,480px)_minmax(0,1fr)]"}`}>
      <a href={href} target="_blank" rel="noopener noreferrer" aria-label={buttonText + " · " + title}
        className="mx-auto block w-full min-w-0 max-w-[480px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
        <Image src={poster} alt={title} width={1800} height={2546}
          sizes={paired ? "480px" : "(min-width: 1240px) 480px, (min-width: 768px) 40vw, (min-width: 512px) 480px, calc(100vw - 2rem)"}
          className="block h-auto w-full" />
      </a>
      <div className={`min-w-0 px-5 pb-6 sm:px-8 sm:pb-8 ${paired ? "" : "md:py-8 xl:px-12"}`}>
        {subtitle && <p className="mb-2 text-xs font-semibold tracking-wide text-accent">{subtitle}</p>}
        <h3 className="text-balance font-heading text-3xl leading-tight text-[#27221f] sm:text-4xl">{title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-[#534b44]">{text.terms}</p>

        <PackageHeading name={text.dinner} hours="17:30–22:00" />
        <dl>
          {dinnerRates.map(({ label, price }) => (
            <Rate key={label} label={label} amount={format.format(price)} />
          ))}
        </dl>

        <PackageHeading name={text.party} hours="22:00–00:00" />
        <dl>
          <Rate label={text.admission} amount={format.format(1500)} />
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-[#534b44]">{text.seating}</p>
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
