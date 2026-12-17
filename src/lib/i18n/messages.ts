import type { Locale } from "./config";
import translatedMessages from "./translated-messages.json";
import { translationOverrides } from "./translation-overrides";

const en = {
  meta: {
    titleDefault: "Royal Phuket City Hotel | Luxury 4-Star Hotel in Phuket Old Town",
    titleTemplate: "%s | Royal Phuket City Hotel",
    description:
      "Experience luxury and comfort at Royal Phuket City Hotel, a 4-star hotel in the heart of Phuket Old Town. 251 elegant rooms, 5 dining venues, and world-class facilities.",
    ogAlt: "Royal Phuket City Hotel - Luxury 4-Star Hotel in Phuket Old Town",
  },
  header: {
    location: "Phuket Old Town, Phuket - Thailand",
    reserve: "Reserve Now",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    viewAll: "View all",
    language: "Language",
    english: "EN",
    thai: "TH",
    switchToEnglish: "View site in English",
    switchToThai: "อ่านเว็บไซต์เป็นภาษาไทย",
  },
  nav: {
    home: "Home",
    rooms: "Rooms & Suites",
    allRooms: "All Rooms & Suites",
    premierSuperior: "Premier Superior",
    premierSuperiorSea: "Premier Superior Sea View",
    premierDeluxe: "Premier Deluxe",
    premierDeluxeSea: "Premier Deluxe Sea View",
    suiteRoom: "Suite Room",
    executiveSuite: "Executive Suite",
    promotions: "Promotions",
    facilities: "Facilities",
    wedding: "Wedding",
    weddingVenues: "Wedding Venues",
    engagement: "Engagement Ceremony",
    thaiWedding: "Thai Wedding",
    chineseWedding: "Chinese Wedding",
    muslimWedding: "Muslim Wedding",
    westernWedding: "Western Wedding",
    lgbtqWedding: "LGBTQ+ Wedding",
    meeting: "Meeting & Events",
    allVenues: "All Venues & Events",
    corporate: "Corporate Conference",
    seminar: "Seminar & Workshop",
    productLaunch: "Product Launch",
    gala: "Gala Dinner & Awards",
    exhibition: "Exhibition & Trade Show",
    concert: "Concert & Live Show",
    comedy: "Stand-Up Comedy",
    talkShow: "Talk Show & Panel",
    graduation: "Graduation Ceremony",
    factSheets: "Download Fact Sheets",
    dining: "Dining",
    yanLong: "Yan Long Chinese Restaurant",
    twist: "TWIST Rooftop Restaurant & Bar",
    about: "About",
    blog: "Blog",
    artist: "Artist",
    royalGreen: "Royal Green",
    sustainability: "Sustainability",
    contact: "Contact",
  },
  footer: {
    blurb:
      "A premier 4-star hotel in the heart of Phuket Old Town, offering 251 elegant rooms, world-class dining, and 9 versatile meeting spaces.",
    reachOut: "Reach Out",
    email: "Email",
    tel: "Tel",
    address1: "154 Phang-Nga Road, Talad Yai, Muang, Phuket",
    address2: "83000, Thailand",
    directions: "Get Directions via Google Map",
    connect: "Let's Connect",
    stayConnected: "Stay Connected",
    copyright: "Royal Phuket City Hotel, All Rights Reserved",
    hotelPolicy: "Hotel Policy",
    terms: "Terms & Conditions",
    privacy: "Privacy Policy",
    cookies: "Cookie Policy",
    disclaimer: "Disclaimer",
    accessibility: "Accessibility",
    seoHotel: "Phuket Hotel",
    seoOldTown: "Phuket Old Town Hotel",
    seoWhere: "Where to Go in Phuket",
    seoWedding: "Wedding",
    seoMice: "MICE",
    seoRestaurant: "Phuket Restaurant",
  },
  common: {
    reserve: "Reserve Now",
    explore: "Explore",
    guests: "Guests",
    seaView: "Partial Sea View",
    discoverMore: "Discover More",
    viewAllFacilities: "View All Facilities",
    exploreRooms: "Explore All Accommodations",
    exploreVenues: "Explore Venues",
    requestProposal: "Request Proposal",
  },
  cookie: {
    aria: "Cookie consent",
    mobile: "We use cookies.",
    learnMore: "Learn more",
    desktop:
      "We use cookies to enhance your browsing experience and analyse site traffic. See our",
    policy: "Cookie Policy",
    decline: "Decline",
    accept: "Accept",
  },
  home: {
    heroTitle: "EFFORTLESS COMFORT,\nEXCEPTIONAL LOCATION",
    heroSubtitle: "Heritage Hospitality at Its Finest",
    welcomeLabel: "Welcome",
    welcomeTitle: "Stay in Phuket Town near the Old Town streets",
    welcomeP1:
      "Royal Phuket City Hotel is a four-star hotel at 154 Phang-Nga Road in Phuket Town. Walk to the shophouses on Thalang Road and the cafés of Soi Romanee. On Sunday evenings, Thalang Road hosts the Lard Yai walking street market.",
    welcomeP2:
      "Choose from 251 rooms and suites. After a morning in town, take a swim in the outdoor pool on the third floor or head up to TWIST for dinner overlooking the city.",
    welcomeP3:
      "For a conference or wedding, guests can stay in the same building as the event. The hotel has nine meeting rooms and indoor and outdoor parking for up to 350 cars.",
    statRooms: "Rooms",
    statRestaurants: "Restaurants",
    statMeeting: "Meeting Rooms",
    statParking: "Parking",
    uspEyebrow: "Around the hotel",
    uspTitle: "Phuket Old Town",
    uspLead:
      "Start with a walk along Phang-Nga Road, then turn towards Thalang Road for local food and historic shopfronts. If you plan to spend a day at the beach, allow time for the drive from Phuket Town.",
    uspLocationTitle: "Getting here",
    uspLocationBody: "For directions, use 154 Phang-Nga Road, Talad Yai, Phuket Town.",
    uspFacilitiesTitle: "Pool and wellness",
    uspFacilitiesBody: "Massage & Spa, Gym, Swimming Pool & Atrium Lounge.",
    uspBreakfastTitle: "International Breakfast",
    uspBreakfastBody: "Thai and international dishes are served on the 19th floor. Check whether breakfast is included in your rate.",
    uspVenuesTitle: "The Venues",
    uspVenuesBody:
      "Choose a meeting room or the Grand Ballroom to suit your guest count and seating plan.",
    roomsLabel: "Accommodations",
    roomsTitle: "Rooms & Suites",
    roomsLead:
      "Experience refined elegance in our thoughtfully designed accommodations, each crafted for your comfort with stunning views of Phuket.",
    miceLabel: "MICE & Corporate",
    miceTitle: "Meetings & Events",
    miceBody:
      "Host your next meeting, conference, or corporate event in one of our 9 versatile venues. With state-of-the-art AV equipment, dedicated event planners, and customised catering, we ensure every gathering is a seamless success.",
    miceRooms: "Meeting Rooms",
    miceCapacity: "Theatre Capacity",
    miceBallroom: "sqm Ballroom",
    weddingLabel: "Celebrations",
    weddingTitle: "Wedding Venues",
    weddingLead:
      "Where love stories become timeless memories. Our dedicated wedding team crafts every detail to absolute perfection.",
    weddingBody:
      "From intimate ceremonies to grand celebrations, every detail is crafted with care. Our 27+ years of experience ensure your day is nothing short of magical.",
    weddingUsps: [
      "27+ years of professional wedding experience",
      "Elegant high ceilings with gorgeous chandeliers",
      "On-site banquet, catering, tech & security teams",
      "Decor for any color palette and floor plan",
      "Dance floor customized to your needs",
      "Spacious private Bridal Suite with en-suite",
      "350 indoor and outdoor parking spaces",
    ],
    venueBallroom: "Grand Ballroom",
    venueTwist: "TWIST Rooftop Bar & Restaurant",
    venueYanLong: "Yan Long Restaurant",
    guestsUpTo: "Up to {n} guests",
    indoorOutdoor: "Indoor + Outdoor",
    indoor: "Indoor",
    diningLabel: "Culinary Experiences",
    diningTitle: "Dining",
    diningLead:
      "From authentic Cantonese cuisine to rooftop cocktails with panoramic views, discover our distinctive venues.",
    ctaTitle: "Comfort, Elegance, and Ocean Views",
    ctaBody:
      "Select your dates to see available rooms, breakfast options and rates at Royal Phuket City Hotel.",
    facilitiesLabel: "Hotel Amenities",
    facilitiesTitle: "Facilities & Services",
    facilitiesLead:
      "Everything you need for a perfect stay, from our outdoor pool on the third floor to our state-of-the-art fitness center.",
    facPool: "Swimming Pool",
    facPoolDesc: "Outdoor pool on the third floor",
    facGym: "Fitness Center",
    facGymDesc: "Modern fitness center",
    facSpa: "Spa & Wellness",
    facSpaDesc: "Rejuvenating treatments",
    facMeeting: "Meeting Rooms",
    facMeetingDesc: "9 versatile spaces",
    facBar: "Rooftop Bar",
    facBarDesc: "Panoramic city views",
    facBus: "Smart Bus",
    facBusDesc: "Complimentary shuttle",
    facLobby: "Lobby & Lounge",
    facLobbyDesc: "Elegant welcome",
    facPark: "Parking",
    facParkDesc: "350 spaces indoors and outdoors",
  },
  roomsPage: {
    heroTitle: "Rooms & Suites",
    heroSubtitle: "Accommodations",
    heroDesc: "251 thoughtfully designed rooms with panoramic views",
    label: "Our Collection",
    title: "Choose Your Perfect Stay",
    subtitle:
      "Each room type offers a unique experience, from city views to panoramic vistas of the Andaman Sea.",
    amenitiesLabel: "In Every Room",
    amenitiesTitle: "Standard Amenities",
    amenitiesSubtitle: "All rooms include these thoughtful touches for your comfort.",
    amenities: [
      "Free High-Speed WiFi",
      "Smart TV",
      "Mini Bar",
      "In-Room Safe",
      "Coffee & Tea",
      "Bathrobes & Slippers",
      "Rain Shower",
      "Premium Toiletries",
      "Work Desk",
      "Air Conditioning",
      "Room Service",
      "Daily Housekeeping",
    ],
    metaTitle: "Rooms & Suites",
    metaDesc:
      "Discover 251 elegant rooms and suites at Royal Phuket City Hotel. From Premier rooms to Executive Suites with stunning views of Phuket Old Town and the Andaman Sea.",
  },
  diningPage: {
    heroTitle: "Dining",
    heroSubtitle: "Culinary Experiences",
    heroDesc: "Distinctive venues, endless culinary discoveries",
    label: "A Culinary Journey",
    title: "Taste the World at Royal Phuket City",
    body: "From authentic Cantonese dim sum to sunset cocktails with panoramic views, our dining venues offer diverse culinary experiences to satisfy every palate. Each restaurant is helmed by passionate chefs dedicated to crafting memorable dishes using the finest local and imported ingredients.",
    metaTitle: "Dining",
    metaDesc:
      "Discover the dining venues at Royal Phuket City Hotel. From authentic Cantonese at Yan Long to rooftop cocktails at TWIST with panoramic views.",
  },
  contactPage: {
    heroTitle: "Contact Us",
    heroSubtitle: "Get in Touch",
    heroDesc: "We're here to help with your inquiries",
    label: "Contact Information",
    title: "Get in Touch",
    metaTitle: "Contact",
    metaDesc:
      "Contact Royal Phuket City Hotel for reservations and inquiries. Located at 154 Phang-Nga Road, Phuket Old Town. Call +66 76 233 355.",
    address: "Address",
    viewMaps: "View on Google Maps",
    phone: "Phone",
    email: "Email",
    checkInOut: "Check-in / Check-out",
    checkIn: "Check-in",
    checkOut: "Check-out",
    followUs: "Follow Us",
    sendMessage: "Send a Message",
    howCanWeHelp: "How Can We Help?",
    mapTitle: "Royal Phuket City Hotel Location",
    namePlaceholder: "Your name",
    subjectPlaceholder: "How can we help?",
    messagePlaceholder: "Your message...",
    hotelAddress: "154 Phang-Nga Road, Talad Yai, Muang, Phuket 83000, Thailand",
    checkInTime: "2:00 PM",
    checkOutTime: "12:00 PM",
  },
  form: {
    name: "Full name",
    email: "Email",
    phone: "Phone",
    inquiry: "Inquiry type",
    subject: "Subject",
    message: "Message",
    send: "Send message",
    sending: "Sending...",
    success: "Thank you. We have received your message and will reply shortly.",
    error: "Could not send your message. Please try again or call the hotel.",
    general: "General inquiry",
    reservation: "Reservation",
    event: "Meeting or event",
    wedding: "Wedding",
    feedback: "Feedback",
  },
  rooms: {
    "premier-superior": {
      short: "The perfect space and place for relaxing with city view and full amenities.",
      views: ["City View"],
      bed: "Twin",
    },
    "premier-superior-partial-sea-view": {
      short: "Wake up to glimpses of the Andaman Sea from your elegantly appointed Premier Superior room.",
      views: ["Partial Sea View"],
      bed: "King or Twin",
    },
    "premier-deluxe": {
      short: "An ideal option for business travelers with everything you expect from a 4-star hotel.",
      views: ["City View"],
      bed: "King or Twin",
    },
    "premier-deluxe-partial-sea-view": {
      short: "Elevated comfort with partial sea views and premium furnishings in 38 m² of luxury.",
      views: ["Partial Sea View"],
      bed: "King or Twin",
    },
    "suite-room": {
      short: "Featuring an impressive living room, comfortable bathroom, and free Wi-Fi in 64 m² of luxury.",
      views: ["Panoramic City View"],
      bed: "King",
    },
    "executive-suite": {
      short: "A luxurious living room, comfortable bathroom with bathtub, and free Wi-Fi in 75 m² of ultimate luxury.",
      views: ["Panoramic Sea & City View"],
      bed: "King",
    },
  },
  restaurants: {
    "yan-long-chinese-restaurant": {
      cuisine: "Chinese",
      floor: "Ground Floor",
      hours: "11:00 AM - 10:00 PM",
      short: "Authentic Cantonese cuisine with dim sum specialties and private dining rooms.",
    },
    "twist-rooftop-restaurant-bar": {
      cuisine: "International",
      floor: "19th Floor",
      hours: "5:00 PM - 12:00 AM",
      short: "Rooftop dining with panoramic views, craft cocktails, and international cuisine.",
    },
  },
  testimonials: {
    label: "Guest Reviews",
    title: "What Our Guests Say",
    prev: "Previous testimonial",
    next: "Next testimonial",
    items: [
      {
        quote:
          "An exceptional stay in the heart of Phuket Old Town. The rooftop views are breathtaking, and the staff made us feel like royalty.",
        author: "Sarah M.",
        location: "London, UK",
      },
      {
        quote:
          "Perfect blend of heritage charm and modern luxury. The Yan Long restaurant served the best dim sum we've ever had.",
        author: "James & Linda T.",
        location: "Sydney, Australia",
      },
      {
        quote:
          "Outstanding location for exploring the old town. The hotel's attention to detail and service exceeded all expectations.",
        author: "Tanaka H.",
        location: "Tokyo, Japan",
      },
      {
        quote:
          "A landmark hotel that perfectly captures the essence of Phuket. The TWIST rooftop bar is a must-visit for sunset views.",
        author: "Michael R.",
        location: "New York, USA",
      },
    ],
  },
  facilitiesHome: {
    rooftopBreakfast: {
      name: "Rooftop Breakfast",
      description: "Start your day with breathtaking views from the 19th floor.",
    },
    pool: {
      name: "Swimming Pool",
      description: "Outdoor pool with sun loungers and poolside service.",
    },
    gym: {
      name: "Fitness Center",
      description: "Hotel guests can use the third-floor fitness centre free of charge.",
    },
    spa: {
      name: "Spa & Massage",
      description: "Rejuvenating treatments inspired by Thai wellness traditions.",
    },
    lounge: {
      name: "Atrium Lounge",
      description: "Elegant space for afternoon tea and light refreshments.",
    },
    bus: {
      name: "Smart Bus",
      description: "Complimentary shuttle service to popular destinations.",
    },
    ev: {
      name: "EV Charger",
      description: "Electric vehicle charging stations for eco-conscious travelers.",
    },
  },
};

type DictionaryShape<T> = T extends string
  ? string
  : T extends readonly (infer U)[]
    ? DictionaryShape<U>[]
    : T extends object
      ? { [K in keyof T]: DictionaryShape<T[K]> }
      : T;

export const thaiStayQuestions = [
  {
    question: "จากโรงแรมเดินไปเที่ยวเมืองเก่าภูเก็ตได้ไหม",
    answer: "เดินจากโรงแรมรอยัล ภูเก็ต ซิตี้ บนถนนพังงาไปยังถนนถลางและซอยรมณีย์ได้ หากมาวันอาทิตย์ ช่วงเย็นมีถนนคนเดินหลาดใหญ่บนถนนถลาง",
  },
  {
    question: "โรงแรมอยู่ติดทะเลไหม",
    answer: "โรงแรมตั้งอยู่ในตัวเมืองภูเก็ต ห้องพักบางประเภทมองเห็นทะเลอันดามัน หากต้องการไปชายหาดต้องเดินทางต่อด้วยรถ",
  },
  {
    question: "มีที่จอดรถและจุดชาร์จรถไฟฟ้าไหม",
    answer: "โรงแรมมีที่จอดรถในร่มและกลางแจ้งรวม 350 คัน พร้อมจุดชาร์จรถยนต์ไฟฟ้า กรุณาสอบถามแผนกต้อนรับว่าจุดชาร์จว่างหรือไม่เมื่อมาถึง",
  },
  {
    question: "ครอบครัวที่มีเด็กควรเลือกห้องพักแบบไหน",
    answer: "ห้องพรีเมียร์ซูพีเรียวิวเมืองมีเตียงคู่แยก ส่วนห้องพรีเมียร์ดีลักซ์มีทั้งแบบเตียงใหญ่และเตียงคู่แยก หากต้องการเตียงเสริม เตียงเด็ก หรือห้องเชื่อมถึงกัน โปรดแจ้งจำนวนผู้ใหญ่และอายุเด็กกับฝ่ายสำรองห้องพักก่อนจอง",
  },
  {
    question: "สระว่ายน้ำมีโซนสำหรับเด็กไหม",
    answer: "สระว่ายน้ำกลางแจ้งชั้น 3 แบ่งโซนเด็กและผู้ใหญ่ ผู้ปกครองต้องดูแลเด็กตลอดเวลา และเด็กอายุต่ำกว่า 12 ปีต้องมีผู้ใหญ่อยู่ด้วย",
  },
  {
    question: "เช็กอินและเช็กเอาต์กี่โมง ราคาห้องพักรวมอาหารเช้าหรือไม่",
    answer: "เช็กอินได้ตั้งแต่ 14.00 น. และเช็กเอาต์ภายใน 12.00 น. อาหารเช้าให้บริการที่ชั้น 19 กรุณาตรวจสอบว่าราคาที่เลือกครอบคลุมอาหารเช้าสำหรับผู้เข้าพักกี่คน",
  },
];

export const thaiHomeMetadata = {
  title: "โรงแรมในตัวเมืองภูเก็ต ใกล้เมืองเก่า | รอยัล ภูเก็ต ซิตี้",
  description:
    "รอยัล ภูเก็ต ซิตี้ โรงแรมในตัวเมืองภูเก็ต บนถนนพังงา เดินไปถนนถลางและซอยรมณีย์ได้ มีสระว่ายน้ำ ฟิตเนส และที่จอดรถ 350 คัน ดูห้องพักและเช็กราคาตามวันเข้าพัก",
};

const th: DictionaryShape<typeof en> = {
  meta: {
    titleDefault: "โรงแรมรอยัล ภูเก็ต ซิตี้ | โรงแรม 4 ดาว ใจกลางเมืองเก่าภูเก็ต",
    titleTemplate: "%s | โรงแรมรอยัล ภูเก็ต ซิตี้",
    description:
      "โรงแรม 4 ดาวใจกลางเมืองเก่าภูเก็ต ห้องพัก 251 ห้อง ร้านอาหาร 5 ร้าน และห้องประชุม 9 ห้อง พร้อมสิ่งอำนวยความสะดวกครบสำหรับทั้งพักผ่อนและทำงาน",
    ogAlt: "โรงแรมรอยัล ภูเก็ต ซิตี้ โรงแรม 4 ดาวใจกลางเมืองเก่าภูเก็ต",
  },
  header: {
    location: "เมืองเก่าภูเก็ต ประเทศไทย",
    reserve: "จองห้องพัก",
    openMenu: "เปิดเมนู",
    closeMenu: "ปิดเมนู",
    viewAll: "ดูทั้งหมด",
    language: "ภาษา",
    english: "EN",
    thai: "ไทย",
    switchToEnglish: "View site in English",
    switchToThai: "อ่านเว็บไซต์เป็นภาษาไทย",
  },
  nav: {
    blog: "บทความ",
    home: "หน้าแรก",
    rooms: "ห้องพัก",
    allRooms: "ห้องพักทั้งหมด",
    premierSuperior: "Premier Superior",
    premierSuperiorSea: "Premier Superior วิวทะเล",
    premierDeluxe: "Premier Deluxe",
    premierDeluxeSea: "Premier Deluxe วิวทะเล",
    suiteRoom: "Suite Room",
    executiveSuite: "Executive Suite",
    promotions: "โปรโมชั่น",
    facilities: "สิ่งอำนวยความสะดวก",
    wedding: "งานแต่งงาน",
    weddingVenues: "สถานที่จัดงานแต่ง",
    engagement: "พิธีหมั้น",
    thaiWedding: "งานแต่งแบบไทย",
    chineseWedding: "งานแต่งแบบจีน",
    muslimWedding: "งานแต่งอิสลาม",
    westernWedding: "งานแต่งแบบตะวันตก",
    lgbtqWedding: "งานแต่ง LGBTQ+",
    meeting: "ประชุมและงาน",
    allVenues: "ห้องประชุมและงานทั้งหมด",
    corporate: "สัมมนาองค์กร",
    seminar: "สัมมนาและเวิร์กช็อป",
    productLaunch: "งานเปิดตัวสินค้า",
    gala: "กาล่าดินเนอร์และมอบรางวัล",
    exhibition: "งานแสดงสินค้า",
    concert: "คอนเสิร์ตและโชว์",
    comedy: "สแตนด์อัพคอมเมดี้",
    talkShow: "ทอล์กโชว์และเสวนา",
    graduation: "พิธีรับปริญญา",
    factSheets: "ดาวน์โหลดข้อมูลห้องประชุม",
    dining: "ห้องอาหาร",
    yanLong: "หยานหลง ภัตตาคารจีน",
    twist: "ทวิสต์ รูฟท็อป บาร์แอนด์เรสเตอรองต์",
    about: "เกี่ยวกับเรา",
    artist: "ศิลปิน",
    royalGreen: "รอยัล กรีน",
    sustainability: "ความยั่งยืน",
    contact: "ติดต่อเรา",
  },
  footer: {
    blurb:
      "โรงแรม 4 ดาวใจกลางเมืองเก่าภูเก็ต ห้องพัก 251 ห้อง ร้านอาหารระดับโรงแรม และห้องประชุม 9 ห้อง ใช้ได้ทั้งงานเล็กและงานใหญ่",
    reachOut: "ติดต่อโรงแรม",
    email: "อีเมล",
    tel: "โทร",
    address1: "154 ถนนพังงา ตำบลตลาดใหญ่ อำเภอเมือง ภูเก็ต",
    address2: "83000 ประเทศไทย",
    directions: "เปิดแผนที่ใน Google Maps",
    connect: "ช่องทางติดตาม",
    stayConnected: "ติดตามเรา",
    copyright: "โรงแรมรอยัล ภูเก็ต ซิตี้ สงวนลิขสิทธิ์",
    hotelPolicy: "นโยบายโรงแรม",
    terms: "ข้อกำหนดและเงื่อนไข",
    privacy: "นโยบายความเป็นส่วนตัว",
    cookies: "นโยบายคุกกี้",
    disclaimer: "ข้อสงวนสิทธิ์",
    accessibility: "การเข้าถึง",
    seoHotel: "โรงแรมภูเก็ต",
    seoOldTown: "โรงแรมเมืองเก่าภูเก็ต",
    seoWhere: "เที่ยวภูเก็ต",
    seoWedding: "งานแต่งงาน",
    seoMice: "งานประชุมและอีเวนต์",
    seoRestaurant: "ร้านอาหารภูเก็ต",
  },
  common: {
    reserve: "จองห้องพัก",
    explore: "ดูรายละเอียด",
    guests: "ท่าน",
    seaView: "วิวทะเลบางส่วน",
    discoverMore: "ดูเพิ่มเติม",
    viewAllFacilities: "ดูสิ่งอำนวยความสะดวกทั้งหมด",
    exploreRooms: "ดูห้องพักทั้งหมด",
    exploreVenues: "ดูสถานที่จัดงาน",
    requestProposal: "ขอใบเสนอราคา",
  },
  cookie: {
    aria: "การยินยอมใช้คุกกี้",
    mobile: "เว็บไซต์นี้ใช้คุกกี้",
    learnMore: "อ่านเพิ่มเติม",
    desktop: "เราใช้คุกกี้เพื่อให้การใช้งานเว็บไซต์ลื่นขึ้น และเพื่อดูสถิติการเข้าชม รายละเอียดอยู่ใน",
    policy: "นโยบายคุกกี้",
    decline: "ไม่ยอมรับ",
    accept: "ยอมรับ",
  },
  home: {
    heroTitle: "โรงแรมในตัวเมืองภูเก็ต\nใกล้ย่านเมืองเก่า",
    heroSubtitle: "รอยัล ภูเก็ต ซิตี้",
    welcomeLabel: "ยินดีต้อนรับ",
    welcomeTitle: "พักบนถนนพังงา เดินเที่ยวเมืองเก่าภูเก็ต",
    welcomeP1:
      "โรงแรมรอยัล ภูเก็ต ซิตี้ เป็นโรงแรม 4 ดาวใจกลางเมืองภูเก็ต ตั้งอยู่ที่ 154 ถนนพังงา ตำบลตลาดใหญ่ จากที่นี่เดินไปชมตึกเก่าบนถนนถลาง แวะร้านกาแฟในซอยรมณีย์ หรือลองชิมอาหารพื้นเมืองได้",
    welcomeP2:
      "เลือกห้องพักหรือห้องสวีทจากทั้งหมด 251 ห้อง พร้อมวิวเมืองหรือวิวทะเลอันดามันตามประเภทห้อง หลังกลับจากเที่ยวในเมือง แวะว่ายน้ำที่สระกลางแจ้งชั้น 3 หรือขึ้นไปชมวิวเมืองที่ห้องอาหาร TWIST บนดาดฟ้า",
    welcomeP3:
      "หากขับรถมา โรงแรมมีที่จอดรถรองรับ 350 คัน สำหรับผู้เดินทางมาทำงาน มีห้องประชุม 9 ห้องให้เลือกตามจำนวนผู้เข้าร่วมงาน",
    statRooms: "ห้องพัก",
    statRestaurants: "ร้านอาหาร",
    statMeeting: "ห้องประชุม",
    statParking: "ที่จอดรถ",
    uspEyebrow: "โรงแรม 4 ดาว",
    uspTitle: "จากโรงแรมไปถนนคนเดินหลาดใหญ่",
    uspLead:
      "เย็นวันอาทิตย์ ลองเดินจากโรงแรมไปถนนถลางเพื่อเที่ยวหลาดใหญ่ ถนนคนเดินในย่านเมืองเก่าภูเก็ต เลือกชิมของกินพื้นเมืองอย่างปอเปี๊ยะสดและโอ้เอ๋ว แล้วเดินกลับโรงแรมโดยไม่ต้องหาที่จอดรถในย่านตลาด",
    uspLocationTitle: "ที่ตั้งโรงแรม",
    uspLocationBody: "154 ถนนพังงา ตำบลตลาดใหญ่ อำเภอเมืองภูเก็ต จังหวัดภูเก็ต 83000",
    uspFacilitiesTitle: "สิ่งอำนวยความสะดวกครบ",
    uspFacilitiesBody: "มีสระว่ายน้ำกลางแจ้ง ฟิตเนส สปา และเอเทรียม เลานจ์",
    uspBreakfastTitle: "อาหารเช้าแบบนานาชาติ",
    uspBreakfastBody: "มีทั้งของไทยและของสากล กินบนรูฟท็อปวิวเมือง",
    uspVenuesTitle: "สถานที่จัดงาน",
    uspVenuesBody:
      "มีห้องจัดงานหลายขนาด ใช้ประชุม จัดเลี้ยง หรือฉลองงานสำคัญได้ตามจำนวนแขก",
    roomsLabel: "ที่พัก",
    roomsTitle: "ที่พักใกล้เมืองเก่าภูเก็ต",
    roomsLead:
      "เลือกห้องพักวิวเมืองหรือวิวทะเลอันดามันบางส่วน หากเดินทางกับครอบครัว ลองเปรียบเทียบพื้นที่ใช้สอยและประเภทเตียงก่อนจอง",
    miceLabel: "งานประชุมและองค์กร",
    miceTitle: "ห้องประชุมและสัมมนาในภูเก็ต",
    miceBody:
      "เลือกห้องประชุมจาก 9 ห้องในตัวเมืองภูเก็ต ตั้งแต่ห้องประชุมผู้บริหาร 10 คน ไปจนถึงแกรนด์บอลรูมสำหรับการประชุมใหญ่ ทีมงานช่วยจัดผังที่นั่ง อาหารว่าง และห้องพักสำหรับผู้เข้าร่วมสัมมนา",
    miceRooms: "ห้องประชุม",
    miceCapacity: "ความจุแบบเธียเตอร์",
    miceBallroom: "ตร.ม. บอลรูม",
    weddingLabel: "งานฉลอง",
    weddingTitle: "สถานที่จัดงานแต่งงานในภูเก็ต",
    weddingLead:
      "จัดพิธีหมั้นช่วงเช้าและงานเลี้ยงฉลองมงคลสมรสช่วงเย็นในโรงแรมเดียวกันบนถนนพังงา",
    weddingBody:
      "เลือกห้องจัดเลี้ยงให้พอดีกับจำนวนแขก แล้วคุยกับทีมงานเรื่องพิธีรดน้ำสังข์ พิธียกน้ำชา เมนูโต๊ะจีนหรือบุฟเฟต์ และห้องพักสำหรับครอบครัวที่เดินทางมาจากต่างจังหวัด",
    weddingUsps: [
      "ประสบการณ์จัดงานแต่งมากกว่า 27 ปี",
      "เพดานสูง โคมไฟระย้า บรรยากาศเหมาะกับงานพิธี",
      "ทีมจัดเลี้ยง อาหาร ระบบเทคนิค และรักษาความปลอดภัยอยู่ในโรงแรม",
      "ตกแต่งตามโทนสีและผังงานที่คู่บ่าวสาวต้องการ",
      "ลานเต้นรำจัดขนาดตามงาน",
      "ห้องเจ้าสาวส่วนตัว พร้อมห้องน้ำในตัว",
      "ที่จอดรถในร่มและกลางแจ้งรวม 350 คัน",
    ],
    venueBallroom: "แกรนด์บอลรูม",
    venueTwist: "ทวิสต์ รูฟท็อป บาร์แอนด์เรสเตอรองต์",
    venueYanLong: "ภัตตาคารหยานหลง",
    guestsUpTo: "รองรับได้ถึง {n} ท่าน",
    indoorOutdoor: "ในร่มและกลางแจ้ง",
    indoor: "ในร่ม",
    diningLabel: "อาหารและเครื่องดื่ม",
    diningTitle: "ร้านอาหารในเมืองภูเก็ต",
    diningLead:
      "แวะชิมติ่มซำมื้อกลางวันที่ภัตตาคารจีนหยานหลง หรือขึ้นไปดูพระอาทิตย์ตกและรับประทานมื้อค่ำที่รูฟท็อปบาร์ TWIST ชั้น 19",
    ctaTitle: "พักสบาย วิวเมืองและทะเล",
    ctaBody:
      "เลือกวันเข้าพักเพื่อดูห้องว่างและราคาห้องพักที่โรงแรมรอยัล ภูเก็ต ซิตี้",
    facilitiesLabel: "สิ่งอำนวยความสะดวก",
    facilitiesTitle: "สิ่งอำนวยความสะดวกและบริการ",
    facilitiesLead:
      "ว่ายน้ำกลางแจ้ง ออกกำลังกายที่ฟิตเนส หรือนัดนวดที่รอยัล เวลเนส สปา ทั้งสามแห่งอยู่ที่ชั้น 3 ของโรงแรม",
    facPool: "สระว่ายน้ำ",
    facPoolDesc: "สระว่ายน้ำกลางแจ้งบนชั้น 3",
    facGym: "ฟิตเนส",
    facGymDesc: "ฟิตเนสพร้อมอุปกรณ์ทันสมัย",
    facSpa: "สปาและสุขภาพ",
    facSpaDesc: "นวดและทรีตเมนต์",
    facMeeting: "ห้องประชุม",
    facMeetingDesc: "9 ห้อง ใช้ได้หลายรูปแบบ",
    facBar: "รูฟท็อปบาร์",
    facBarDesc: "วิวเมืองแบบพาโนรามา",
    facBus: "สมาร์ทบัส",
    facBusDesc: "รถรับส่งฟรี",
    facLobby: "ล็อบบี้และเลานจ์",
    facLobbyDesc: "พื้นที่ต้อนรับกว้าง เงียบ ใช้รอได้สบาย",
    facPark: "ที่จอดรถ",
    facParkDesc: "ในร่มและกลางแจ้งรวม 350 คัน",
  },
  roomsPage: {
    heroTitle: "ที่พักในตัวเมืองภูเก็ต ใกล้เมืองเก่า",
    heroSubtitle: "เลือกห้องพักตามวิวและขนาดห้อง",
    heroDesc: "ห้องพัก 251 ห้องบนถนนพังงา เดินไปถนนคนเดินหลาดใหญ่ได้ มีที่จอดรถในร่มและกลางแจ้ง",
    label: "ห้องพักของโรงแรม",
    title: "เลือกห้องที่ใช่กับการพักครั้งนี้",
    subtitle:
      "ห้องพรีเมียร์ซูพีเรียวิวเมืองมีเตียงแฝด ห้องพรีเมียร์ดีลักซ์มีให้เลือกทั้งเตียงใหญ่และเตียงแฝด ส่วนห้องสวีทมีพื้นที่นั่งเล่นแยกจากห้องนอน",
    amenitiesLabel: "ในทุกห้อง",
    amenitiesTitle: "สิ่งอำนวยความสะดวกมาตรฐาน",
    amenitiesSubtitle: "ทุกห้องมีรายการเหล่านี้ไว้ให้ใช้ได้เลยตั้งแต่เข้าพัก",
    amenities: [
      "ไวไฟความเร็วสูง",
      "สมาร์ททีวี",
      "มินิบาร์",
      "ตู้เซฟในห้อง",
      "กาแฟและชา",
      "เสื้อคลุมอาบน้ำและรองเท้าสลิปเปอร์",
      "ฝักบัวเรนชาวเวอร์",
      "ชุดเครื่องอาบน้ำเกรดโรงแรม",
      "โต๊ะทำงาน",
      "เครื่องปรับอากาศ",
      "รูมเซอร์วิส",
      "ทำความสะอาดทุกวัน",
    ],
    metaTitle: "ที่พักในตัวเมืองภูเก็ต ใกล้ถนนคนเดิน มีที่จอดรถ",
    metaDesc:
      "เลือกห้องพักใกล้เมืองเก่าภูเก็ตที่โรงแรมรอยัล ภูเก็ต ซิตี้ โรงแรม 4 ดาวบนถนนพังงา ใกล้ บขส. ภูเก็ต แห่งที่ 1 พร้อมสระว่ายน้ำและที่จอดรถ 350 คัน",
  },
  diningPage: {
    heroTitle: "ร้านอาหารในเมืองภูเก็ต",
    heroSubtitle: "เลือกห้องอาหารตามมื้อและโอกาส",
    heroDesc: "จากติ่มซำที่ชั้น 1 ถึงมื้อค่ำพร้อมวิวเมืองที่ชั้น 19",
    label: "ร้านอาหารในโรงแรม",
    title: "กินในโรงแรม ให้ครบทั้งวัน",
    body: "เริ่มเช้าด้วยบุฟเฟต์อาหารเช้าบนชั้น 19 เวลา 06.30–10.30 น. ถ้าชอบติ่มซำ แวะหยานหลงช่วง 11.00–14.00 น. หรือจองห้องส่วนตัวสำหรับมื้อครอบครัว ช่วงเย็น TWIST เปิดตั้งแต่ 17.00 น. เหมาะสำหรับชมวิวเมืองก่อนพระอาทิตย์ตก",
    metaTitle: "ร้านอาหารในเมืองภูเก็ต ติ่มซำและรูฟท็อปบาร์",
    metaDesc:
      "ดูเวลาเปิดห้องอาหารโรงแรมรอยัล ภูเก็ต ซิตี้ เลือกบุฟเฟต์อาหารเช้า ติ่มซำและโต๊ะจีนที่หยานหลง หรือจองโต๊ะชมวิวเมืองภูเก็ตที่ TWIST ชั้น 19",
  },
  contactPage: {
    heroTitle: "ติดต่อเรา",
    heroSubtitle: "สอบถามและจองห้อง",
    heroDesc: "ทีมโรงแรมพร้อมรับเรื่องจองห้อง งานแต่ง และงานประชุม",
    label: "ช่องทางติดต่อ",
    title: "คุยกับโรงแรมโดยตรง",
    metaTitle: "ติดต่อเรา",
    metaDesc:
      "ติดต่อโรงแรมรอยัล ภูเก็ต ซิตี้ เพื่อจองห้องหรือสอบถามรายละเอียด 154 ถนนพังงา เมืองเก่าภูเก็ต โทร +66 76 233 355",
    address: "ที่อยู่",
    viewMaps: "เปิดแผนที่ใน Google Maps",
    phone: "โทรศัพท์",
    email: "อีเมล",
    checkInOut: "เช็คอิน / เช็คเอาต์",
    checkIn: "เช็คอิน",
    checkOut: "เช็คเอาต์",
    followUs: "ติดตามเรา",
    sendMessage: "ส่งข้อความ",
    howCanWeHelp: "ต้องการให้ช่วยเรื่องอะไร?",
    mapTitle: "ตำแหน่งโรงแรมรอยัล ภูเก็ต ซิตี้",
    namePlaceholder: "ชื่อของคุณ",
    subjectPlaceholder: "เรื่องที่ต้องการสอบถาม",
    messagePlaceholder: "รายละเอียดข้อความ",
    hotelAddress: "154 ถนนพังงา ตำบลตลาดใหญ่ อำเภอเมือง ภูเก็ต 83000 ประเทศไทย",
    checkInTime: "14:00 น.",
    checkOutTime: "12:00 น.",
  },
  form: {
    name: "ชื่อ-นามสกุล",
    email: "อีเมล",
    phone: "เบอร์โทร",
    inquiry: "เรื่องที่ต้องการติดต่อ",
    subject: "หัวข้อ",
    message: "รายละเอียด",
    send: "ส่งข้อความ",
    sending: "กำลังส่ง...",
    success: "ได้รับข้อความแล้ว ทางโรงแรมจะติดต่อกลับโดยเร็ว",
    error: "ส่งไม่สำเร็จ กรุณาลองอีกครั้ง หรือโทรหาโรงแรมโดยตรง",
    general: "สอบถามทั่วไป",
    reservation: "จองห้องพัก",
    event: "ประชุมหรืองานอีเวนต์",
    wedding: "งานแต่งงาน",
    feedback: "ความคิดเห็น",
  },
  rooms: {
    "premier-superior": {
      short: "ห้องพักสบาย วิวเมือง อุปกรณ์ครบ ใช้พักผ่อนหลังเดินเมืองเก่าได้เลย",
      views: ["วิวเมือง"],
      bed: "เตียงแฝด",
    },
    "premier-superior-partial-sea-view": {
      short: "ห้อง Premier Superior ที่มองทะเลอันดามันได้จากหน้าต่าง ตื่นมาก็เห็นน้ำ",
      views: ["วิวทะเลบางส่วน"],
      bed: "เตียงคิงหรือเตียงแฝด",
    },
    "premier-deluxe": {
      short: "ห้องกว้างขึ้น เหมาะกับคนมาทำงาน มีพื้นที่นั่งและโต๊ะทำงานใช้ได้จริง",
      views: ["วิวเมือง"],
      bed: "เตียงคิงหรือเตียงแฝด",
    },
    "premier-deluxe-partial-sea-view": {
      short: "ห้อง 38 ตร.ม. เฟอร์นิเจอร์ชุดพรีเมียม มองทะเลได้จากมุมห้อง",
      views: ["วิวทะเลบางส่วน"],
      bed: "เตียงคิงหรือเตียงแฝด",
    },
    "suite-room": {
      short: "ห้องสวีท 64 ตร.ม. มีห้องนั่งเล่นแยกจากห้องนอน ห้องน้ำกว้าง ไวไฟฟรี",
      views: ["วิวเมืองแบบพาโนรามา"],
      bed: "เตียงคิง",
    },
    "executive-suite": {
      short: "ห้องสวีท 75 ตร.ม. มีห้องนั่งเล่น อ่างอาบน้ำ และวิวทะเลกับเมืองในห้องเดียว",
      views: ["วิวทะเลและเมือง"],
      bed: "เตียงคิง",
    },
  },
  restaurants: {
    "yan-long-chinese-restaurant": {
      cuisine: "อาหารจีน",
      floor: "ชั้น 1",
      hours: "11:00 - 22:00 น.",
      short: "ติ่มซำมื้อกลางวัน 11.00–14.00 น. อาหารจีนกวางตุ้งและห้อง VIP สำหรับรับรองแขก",
    },
    "twist-rooftop-restaurant-bar": {
      cuisine: "นานาชาติ",
      floor: "ชั้น 19",
      hours: "17:00 - 24:00 น.",
      short: "ร้านอาหารและบาร์ดาดฟ้าชั้น 19 ชมวิวเมืองภูเก็ตแบบพาโนรามาช่วงพระอาทิตย์ตก",
    },
  },
  testimonials: {
    label: "รีวิวจากผู้เข้าพัก",
    title: "แขกพูดถึงโรงแรมอย่างไร",
    prev: "รีวิวก่อนหน้า",
    next: "รีวิวถัดไป",
    items: [
      {
        quote:
          "พักแล้วรู้สึกอยู่ใจกลางเมืองเก่าจริง ๆ วิวบนดาดฟ้าดีมาก พนักงานดูแลละเอียด ไม่ต้องขอซ้ำ",
        author: "Sarah M.",
        location: "ลอนดอน สหราชอาณาจักร",
      },
      {
        quote:
          "โรงแรมดูคลาสสิกแต่ใช้ชีวิตได้สบาย ติ่มซำที่หยานหลงอร่อยจนต้องสั่งเพิ่ม",
        author: "James & Linda T.",
        location: "ซิดนีย์ ออสเตรเลีย",
      },
      {
        quote:
          "ออกจากโรงแรมแล้วเดินเมืองเก่าได้เลย รายละเอียดห้องและการบริการเกินที่คาดไว้",
        author: "Tanaka H.",
        location: "โตเกียว ญี่ปุ่น",
      },
      {
        quote:
          "เป็นโรงแรมแลนด์มาร์กของภูเก็ตเมือง ทวิสต์ตอนพระอาทิตย์ตกไม่ควรพลาด",
        author: "Michael R.",
        location: "นิวยอร์ก สหรัฐอเมริกา",
      },
    ],
  },
  facilitiesHome: {
    rooftopBreakfast: {
      name: "อาหารเช้าบนดาดฟ้า",
      description: "เริ่มวันด้วยวิวเมืองจากชั้น 19",
    },
    pool: {
      name: "สระว่ายน้ำ",
      description: "สระกลางแจ้ง มีเตียงอาบแดดและบริการริมสระ",
    },
    gym: {
      name: "ฟิตเนส",
      description: "ผู้เข้าพักใช้บริการฟิตเนสที่ชั้น 3 ได้ฟรี",
    },
    spa: {
      name: "สปาและนวด",
      description: "ทรีตเมนต์สไตล์ไทย สำหรับคลายเมื่อยหลังเดินทาง",
    },
    lounge: {
      name: "เอเทรียม เลานจ์",
      description: "นั่งดื่มน้ำชา กาแฟ หรือของว่างเบา ๆ กลางล็อบบี้",
    },
    bus: {
      name: "สมาร์ทบัส",
      description: "รถรับส่งฟรีไปจุดท่องเที่ยวยอดนิยม",
    },
    ev: {
      name: "จุดชาร์จรถไฟฟ้า",
      description: "มีสถานีชาร์จสำหรับผู้เดินทางด้วยรถ EV",
    },
  },
};

export type Dictionary = DictionaryShape<typeof en>;

export function getDictionary(locale: Locale): Dictionary {
  if (locale === "en") return en;
  if (locale === "th") return th;
  const translations: Record<string, string> = { ...translatedMessages[locale], ...translationOverrides[locale] };
  const heroTitles = {
    ru: "КОМФОРТ БЕЗ ЗАБОТ,\nПРЕВОСХОДНОЕ РАСПОЛОЖЕНИЕ",
    ar: "راحة تامة،\nوموقع مميز",
    hi: "सहज आराम,\nबेहतरीन लोकेशन",
    ja: "心地よい滞在、\n抜群のロケーション",
    ko: "편안한 휴식,\n뛰어난 위치",
    zh: "舒适入住，\n尽享优越地段",
  };
  const reserveLabels = {
    ru: "Забронировать",
    ar: "احجز الآن",
    hi: "अभी बुक करें",
    ja: "今すぐ予約",
    ko: "지금 예약",
    zh: "立即预订",
  };

  function translate(value: unknown): unknown {
    if (typeof value === "string") {
      return translations[value.replace(/\s+/g, " ").trim()] ?? value;
    }
    if (Array.isArray(value)) return value.map(translate);
    if (value && typeof value === "object") {
      return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, translate(item)]));
    }
    return value;
  }

  const result = translate(en) as Dictionary;
  result.home.heroTitle = heroTitles[locale];
  result.header.reserve = reserveLabels[locale];
  result.common.reserve = reserveLabels[locale];
  return result;
}
