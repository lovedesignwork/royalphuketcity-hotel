import { RESTAURANT_DETAILS, type RestaurantDetail } from "@/lib/restaurant-data";
import type { Locale } from "./config";

export const diningVenuePage = {
  en: {
    cuisineSuffix: "Cuisine",
    location: "Location",
    hours: "Hours",
    reservations: "Reservations",
    experience: "The Experience",
    highlights: "Highlights",
    gallery: "Gallery",
    reserveTitle: "Make a Reservation",
    reserveDesc:
      "For reservations or special requests, please contact us directly or book your stay to enjoy our exceptional dining experiences.",
    callToReserve: "Call to Reserve",
    visitWebsite: "Visit the Website",
    otherVenues: "Explore Other Venues",
  },
  th: {
    cuisineSuffix: "",
    location: "ชั้น",
    hours: "เวลาเปิด",
    reservations: "จองโต๊ะ",
    experience: "อาหารและบรรยากาศ",
    highlights: "จุดเด่น",
    gallery: "ภาพร้าน",
    reserveTitle: "จองโต๊ะ",
    reserveDesc:
      "เลือกวัน เวลา และจำนวนแขกกับทางร้าน หากต้องการห้องส่วนตัวหรือโต๊ะชมวิว กรุณาแจ้งเมื่อจอง",
    callToReserve: "โทรจองโต๊ะ",
    visitWebsite: "เข้าเว็บไซต์ร้าน",
    otherVenues: "ร้านอาหารอื่นในโรงแรม",
  },
} as const;

type RestaurantText = Pick<
  RestaurantDetail,
  "name" | "cuisine" | "floor" | "hours" | "description" | "highlights"
> & {
  metaDesc: string;
  metaTitle: string;
  phone: string;
};

const restaurantsTh: Record<string, RestaurantText> = {
  "yan-long-chinese-restaurant": {
    name: "หยานหลง ภัตตาคารจีน",
    cuisine: "อาหารจีนกวางตุ้ง",
    floor: "ชั้น 1",
    phone: "+66 61 172 9697",
    hours: "11:00 - 22:00 น.",
    metaTitle: "หยานหลง ร้านอาหารจีนในภูเก็ต ติ่มซำและห้อง VIP",
    metaDesc:
      "ร้านติ่มซำในเมืองภูเก็ตที่ชั้น 1 โรงแรมรอยัล ภูเก็ต ซิตี้ เสิร์ฟติ่มซำเวลา 11.00–14.00 น. พร้อมอาหารจีนกวางตุ้ง โต๊ะจีน และห้องส่วนตัวสำหรับกลุ่มไม่เกิน 50 ท่าน",
    description: [
      "ภัตตาคารหยานหลงเป็นร้านอาหารจีนในเมืองภูเก็ต อยู่ชั้น 1 ของโรงแรมรอยัล ภูเก็ต ซิตี้ บนถนนพังงา หากมารับประทานติ่มซำ แนะนำให้มาช่วง 11.00–14.00 น. ลองเริ่มด้วยฮะเก๋ากุ้งและชาจีน",
      "สำหรับมื้อครอบครัวที่อยากแบ่งกันชิมอาหารจีนดั้งเดิมแบบกวางตุ้ง ลองเลือกเป็ดปักกิ่ง หมูแดง และอาหารทะเลตามฤดูกาล หากต้องการจัดเลี้ยงแบบโต๊ะจีน แจ้งจำนวนแขกและงบประมาณต่อโต๊ะกับทางร้าน",
      "สำหรับห้อง VIP รับรองลูกค้าหรืองานวันเกิด มีห้องบูติก 3 ห้อง ห้องละไม่เกิน 10 ท่าน และห้องแกรนด์สำหรับกลุ่มไม่เกิน 50 ท่าน กรุณาสอบถามยอดใช้จ่ายขั้นต่ำของแต่ละห้องก่อนจอง",
    ],
    highlights: [
      "ติ่มซำทุกวัน 11.00–14.00 น.",
      "รับรายการอาหารสุดท้าย 21.30 น.",
      "ห้องอาหารส่วนตัวสำหรับรับรองแขก",
      "หมูแดงและเป็ดย่างแบบกวางตุ้ง",
      "เมนูโต๊ะจีนสำหรับกลุ่ม",
      "อาหารทะเลตามฤดูกาล",
    ],
  },
  "twist-rooftop-restaurant-bar": {
    name: "TWIST รูฟท็อปบาร์และร้านอาหาร",
    cuisine: "อาหารนานาชาติ",
    floor: "ชั้น 19",
    phone: "+66 99 157 8143",
    hours: "17:00 - 24:00 น.",
    metaTitle: "TWIST รูฟท็อปบาร์ในเมืองภูเก็ต ชมวิวชั้น 19",
    metaDesc:
      "ชมพระอาทิตย์ตกและวิวพาโนรามาของภูเก็ตทาวน์ที่ TWIST ร้านอาหารและบาร์ดาดฟ้าชั้น 19 โรงแรมรอยัล ภูเก็ต ซิตี้ เปิดทุกวัน 17.00–24.00 น. ดูเมนูและจองโต๊ะ",
    description: [
      "TWIST เป็นร้านอาหารบนตึกสูงในเมืองภูเก็ต ขึ้นลิฟต์จากล็อบบี้โรงแรมรอยัล ภูเก็ต ซิตี้ ไปที่ชั้น 19 จากร้านมองเห็นหลังคาย่านเมืองเก่า แนวภูเขา และทะเลอันดามันในวันที่อากาศเปิด",
      "หากกำลังมองหาร้านอาหารวิวสวยในเมืองภูเก็ตสำหรับดูพระอาทิตย์ตก ลองจองช่วงต้นเย็นแล้วแจ้งว่าต้องการโต๊ะชมวิว เวลาพระอาทิตย์ตกเปลี่ยนไปตามฤดูกาล และทัศนวิสัยขึ้นอยู่กับสภาพอากาศ",
      "หลังพระอาทิตย์ตก ชมวิวเมืองภูเก็ตยามค่ำจากรูฟท็อปบาร์ เลือกค็อกเทลคู่กับอาหารจานโปรด หรือแจ้งทางร้านล่วงหน้าหากต้องการจัดมื้อพิเศษสำหรับวันเกิดหรือวันครบรอบ",
    ],
    highlights: [
      "วิวพาโนรามาจากชั้น 19",
      "ค็อกเทลช่วงพระอาทิตย์ตก",
      "ดนตรีสดในบางคืน โปรดสอบถามตารางก่อนมา",
      "อาหารนานาชาติและอาหารทะเล",
      "มื้อค่ำสำหรับคู่รักและกลุ่มเพื่อน",
      "สอบถามการจัดงานส่วนตัวได้ที่ร้าน",
    ],
  },
};

export function getDiningVenueCopy(locale: Locale) {
  return diningVenuePage[locale === "th" ? "th" : "en"];
}

export function getLocalizedRestaurantDetail(
  slug: string,
  locale: Locale
): RestaurantDetail | undefined {
  const base = RESTAURANT_DETAILS[slug];
  if (!base) return undefined;
  if (locale !== "th") return base;
  const copy = restaurantsTh[slug];
  if (!copy) return base;
  return {
    ...base,
    name: copy.name,
    cuisine: copy.cuisine,
    floor: copy.floor,
    hours: copy.hours,
    phone: copy.phone,
    description: copy.description,
    highlights: copy.highlights,
  };
}

export function getRestaurantMeta(slug: string, locale: Locale) {
  const restaurant = getLocalizedRestaurantDetail(slug, locale);
  const copy = locale === "th" ? restaurantsTh[slug] : undefined;
  return {
    name: copy?.metaTitle ?? restaurant?.name ?? slug,
    metaDesc:
      copy?.metaDesc ??
      (slug === "yan-long-chinese-restaurant"
        ? "Authentic Cantonese cuisine at Yan Long Chinese Restaurant. Award-winning Peking duck, dim sum, and traditional Chinese dishes at Royal Phuket City Hotel."
        : "TWIST Rooftop Restaurant & Bar on the 19th floor. Panoramic sunset views of Phuket, craft cocktails, and international cuisine at Royal Phuket City Hotel."),
  };
}
