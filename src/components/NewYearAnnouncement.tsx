import Image from "next/image";
import { ArrowRight } from "@phosphor-icons/react";
import { useLocale } from "@/components/i18n/LocaleProvider";
import type { Locale } from "@/lib/i18n/config";

type EventCopy = {
  intro: string;
  rates: string;
  dinner: string;
  child: string;
  party: string;
};

// Standard packages on TWIST's nye2027 booking page. Checkout applies eligible discounts.
const copy: Record<Locale, EventCopy> = {
  en: {
    intro: "Dine above Phuket Old Town, then watch the midnight fireworks from the rooftop. The international buffet runs from 17:30 to 22:00, followed by the after-party until 01:00.",
    rates: "Standard tickets", dinner: "Dinner & after-party · Adult", child: "Buffet dinner · Child (7–12)", party: "After-party only · Adult",
  },
  th: {
    intro: "รับประทานอาหารพร้อมชมวิวเมืองเก่าภูเก็ต แล้วชมพลุเที่ยงคืนจากดาดฟ้า บุฟเฟต์นานาชาติให้บริการเวลา 17:30–22:00 น. ต่อด้วยอาฟเตอร์ปาร์ตี้ถึง 01:00 น.",
    rates: "ราคาบัตรปกติ", dinner: "อาหารค่ำและอาฟเตอร์ปาร์ตี้ · ผู้ใหญ่", child: "บุฟเฟต์อาหารค่ำ · เด็ก (7–12 ปี)", party: "เฉพาะอาฟเตอร์ปาร์ตี้ · ผู้ใหญ่",
  },
  ru: {
    intro: "Поужинайте с видом на Старый город Пхукета и встретьте полночь под фейерверки на крыше. Международный шведский стол открыт с 17:30 до 22:00, затем вечеринка продлится до 01:00.",
    rates: "Стандартные цены", dinner: "Ужин и вечеринка · Взрослый", child: "Шведский стол · Ребёнок (7–12 лет)", party: "Только вечеринка · Взрослый",
  },
  ar: {
    intro: "استمتع بالعشاء فوق مدينة بوكيت القديمة وشاهد ألعاب منتصف الليل النارية من السطح. يبدأ البوفيه العالمي الساعة 17:30 ويستمر حتى 22:00، ثم تتواصل الحفلة حتى 01:00.",
    rates: "أسعار التذاكر العادية", dinner: "العشاء والحفلة · للبالغين", child: "بوفيه العشاء · للأطفال (7–12 سنة)", party: "الحفلة فقط · للبالغين",
  },
  hi: {
    intro: "फुकेत के पुराने शहर के नज़ारों के साथ डिनर करें और आधी रात को छत से आतिशबाज़ी देखें। अंतरराष्ट्रीय बुफ़े का समय 17:30 से 22:00 है। इसके बाद पार्टी 01:00 तक चलेगी।",
    rates: "सामान्य टिकट दरें", dinner: "डिनर और आफ़्टर-पार्टी · वयस्क", child: "बुफ़े डिनर · बच्चे (7–12 वर्ष)", party: "केवल आफ़्टर-पार्टी · वयस्क",
  },
  ja: {
    intro: "プーケット旧市街を見渡す屋上でディナーを楽しみ、午前0時の花火を眺めませんか。各国料理のビュッフェは17:30から22:00まで、その後は翌1:00までアフターパーティーが続きます。",
    rates: "通常料金", dinner: "ディナーとアフターパーティー（大人）", child: "ディナービュッフェ（7〜12歳）", party: "アフターパーティーのみ（大人）",
  },
  ko: {
    intro: "푸껫 올드타운이 내려다보이는 루프톱에서 저녁 식사와 자정의 불꽃놀이를 즐겨 보세요. 세계 각국의 요리를 선보이는 뷔페는 17:30부터 22:00까지, 애프터파티는 이어서 다음 날 01:00까지 진행됩니다.",
    rates: "일반 요금", dinner: "저녁 식사 및 애프터파티 · 성인", child: "저녁 뷔페 · 어린이 (7~12세)", party: "애프터파티만 · 성인",
  },
  zh: {
    intro: "在屋顶俯瞰普吉老城，享用晚餐，欣赏午夜烟花。国际自助晚餐从17:30供应至22:00，随后举行的派对持续至次日01:00。",
    rates: "标准票价", dinner: "晚餐及派对 · 成人", child: "自助晚餐 · 儿童（7至12岁）", party: "仅派对 · 成人",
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
  const packages = [
    { label: text.dinner, price: 3000 },
    { label: text.child, price: 1500 },
    { label: text.party, price: 500 },
  ];

  return (
    <article className={`grid min-w-0 items-center gap-y-6 bg-[#f6f3ed] [overflow-wrap:anywhere] ${paired ? "" : "min-[900px]:grid-cols-[1.15fr_1fr]"}`}>
      <figure className="min-w-0 bg-[#151224] text-white">
        <Image src="https://twistphuket.com/festive/nye-fireworks-hero.webp" alt=""
          width={2560} height={1360}
          sizes="(min-width: 1536px) 800px, (min-width: 900px) 54vw, 100vw"
          className="block h-auto w-full" />
        <figcaption className="border-t border-white/20 px-5 py-4 font-heading text-lg sm:px-8 sm:text-2xl">
          TWIST Rooftop Restaurant &amp; Bar
        </figcaption>
      </figure>
      <div className={`min-w-0 px-5 pb-6 sm:px-8 sm:pb-8 ${paired ? "" : "min-[900px]:py-8 xl:px-12"}`}>
        {subtitle && <p className="mb-3 text-xs font-semibold tracking-wide text-accent">{subtitle}</p>}
        <h3 className="text-balance font-heading text-3xl leading-tight text-[#27221f] sm:text-4xl xl:text-5xl">{title}</h3>
        <p className="mt-4 leading-relaxed text-[#534b44]">{text.intro}</p>
        <h4 className="mt-6 mb-2 text-xs font-semibold tracking-wider text-accent uppercase">{text.rates}</h4>
        <dl className="border-t border-[#d9d1c4]">
          {packages.map(({ label, price }) => (
            <div key={label} className="flex items-baseline justify-between gap-3 border-b border-[#d9d1c4] py-2 text-sm">
              <dt className="min-w-0">{label}</dt>
              <dd className="shrink-0 font-semibold tabular-nums">{format.format(price)}</dd>
            </div>
          ))}
        </dl>
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label={buttonText + " · " + title}
          className="mt-6 inline-flex min-h-11 max-w-full items-center justify-center gap-4 bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
          {buttonText}<ArrowRight aria-hidden="true" size={18} className="shrink-0 rtl:rotate-180" />
        </a>
      </div>
    </article>
  );
}
