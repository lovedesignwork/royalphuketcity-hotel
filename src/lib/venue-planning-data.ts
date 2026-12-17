export interface VenuePlanningGuideData {
  id: string;
  label: string;
  title: string;
  introduction: string;
  options: { title: string; description: string; link?: { label: string; href: string } }[];
  briefTitle: string;
  briefItems: string[];
  questionsTitle: string;
  questions: { question: string; answer: string }[];
  links: { label: string; href: string }[];
}

// Use the existing venue pages, room table and hotel services as the source.
// Prices, package inclusions, exclusivity and date availability need a proposal.
export const WEDDING_PLANNING_GUIDE: VenuePlanningGuideData = {
  id: "wedding-planning",
  label: "Your celebration in Phuket Town",
  title: "Choose the Setting for Your Wedding in Phuket",
  introduction:
    "Royal Phuket City Hotel brings ceremony spaces, reception catering and guest rooms together on Phang-Nga Road in Phuket Town. Start with the parts of the day you want to host, then ask the wedding team to recommend a room and layout for your guest count.",
  options: [
    {
      title: "Ceremony and engagement",
      description:
        "Explore the Thai, Chinese, Western and other ceremony options below. Tell the team which traditions you want to include and whether the ceremony and reception will take place on the same day.",
    },
    {
      title: "Ballroom reception",
      description:
        "The Grand Ballroom has 1,637 sqm of space. Compare the published banquet layouts before choosing a guest count: dining tables, a stage, ceremony space and a dance floor each affect the final seating plan.",
    },
    {
      title: "Guest accommodation",
      description:
        "Keep visiting friends and family at the same hotel as the celebration. Include their stay dates and approximate room requirements in your enquiry so accommodation can be discussed alongside the event.",
    },
  ],
  briefTitle: "What to Include in Your Wedding Enquiry",
  briefItems: [
    "Preferred date, alternative dates and estimated guest count.",
    "Ceremony traditions, reception timing and preferred dining style.",
    "Budget range, décor ideas, entertainment and any outside suppliers.",
    "Guest room needs and dietary or accessibility requirements to discuss.",
  ],
  questionsTitle: "Wedding Venue Planning Questions",
  questions: [
    {
      question: "How many guests can attend a wedding reception?",
      answer:
        "Use the banquet columns in the meeting and function room table as a starting point. The ballroom's 2,300-person figure is for theatre seating, not a wedding dinner. Ask the team to confirm capacity for your tables, stage, dance floor and ceremony arrangements.",
    },
    {
      question: "What is included in a wedding package?",
      answer:
        "Request a proposal for your date, guest count and chosen ceremony. Ask for an itemised breakdown of venue use, menus, décor, sound and lighting, accommodation, taxes and any additional charges before comparing packages.",
    },
    {
      question: "Can we discuss catering and rooms together?",
      answer:
        "Yes. The hotel offers wedding catering and guest accommodation. Share your dining plans and stay dates with the wedding team, and ask them to specify the menus, room arrangements and availability in your proposal.",
    },
  ],
  links: [
    { label: "Request a wedding proposal", href: "#wedding-inquiry" },
    { label: "Compare reception layouts", href: "/meeting-events#room-capacities" },
    { label: "Explore rooms and suites", href: "/rooms-suites" },
  ],
};

export const MEETING_PLANNING_GUIDE: VenuePlanningGuideData = {
  id: "meeting-planning",
  label: "Plan around your programme",
  title: "Choose Your Phuket Meeting Venue Layout",
  introduction:
    "The hotel has 9 meeting rooms, with individual rooms and combined configurations listed in the capacity table. Match the seating style to your agenda before comparing capacities, then discuss catering, equipment and delegate accommodation with the events team.",
  options: [
    {
      title: "Boardroom discussions",
      description:
        "Compare Si-Rea and the boardroom or U-shape columns for smaller discussions. Include the number of participants, presentation needs and any private breakout sessions in your brief.",
    },
    {
      title: "Training and seminars",
      description:
        "Compare classroom layouts in Raya, the smaller meeting rooms and the ballroom configurations. Tell the team whether delegates need desks, group work areas, demonstrations or space for equipment.",
    },
    {
      title: "Conferences and banquets",
      description:
        "The 1,637 sqm Grand Ballroom is listed for up to 2,300 in theatre seating. Classroom, cocktail and banquet layouts have different capacities; allow for staging, production and catering when confirming your plan.",
    },
  ],
  briefTitle: "What to Include in Your Event Brief",
  briefItems: [
    "Event date, start and finish times, delegate count and agenda.",
    "Preferred seating layout, stage requirements and breakout rooms.",
    "Displays, microphones, presentation connections and technical support needs.",
    "Coffee breaks, meals, dietary requirements and overnight room needs.",
  ],
  questionsTitle: "Meeting and Conference Planning Questions",
  questions: [
    {
      question: "How should we compare meeting room capacities?",
      answer:
        "Use the column for your actual seating style. Theatre seating has no delegate desks; classroom, boardroom and banquet setups use space differently. The table includes combined rooms, so its rows are not a count of separate rooms available at the same time.",
    },
    {
      question: "What AV equipment and event services are available?",
      answer:
        "The hotel's service list includes projectors, display screens, microphones, sound systems, staging, catering and AV technician support. Share your equipment list and ask the team to confirm availability, room suitability and any charges in the proposal.",
    },
    {
      question: "Can the proposal include food and delegate accommodation?",
      answer:
        "Yes. Share your coffee-break and meal schedule, dietary requirements, stay dates and approximate room count. Ask for venue hire, equipment, catering, accommodation, taxes and additional services to be listed separately so you can compare the full event cost.",
    },
  ],
  links: [
    { label: "Request an event proposal", href: "#event-inquiry" },
    { label: "Compare room capacities", href: "#room-capacities" },
    { label: "View the floor plan", href: "#floor-plan" },
  ],
};

export const THAI_WEDDING_PLANNING_GUIDE: VenuePlanningGuideData = {
  id: "wedding-planning",
  label: "วางแผนงานแต่งงาน",
  title: "เลือกห้องจัดเลี้ยงงานแต่งตามจำนวนแขก",
  introduction:
    "ลองแยกจำนวนแขกในพิธีเช้าและงานเลี้ยงเย็นก่อนเลือกห้อง ตัวอย่างต่อไปนี้อ้างอิงจากตารางความจุของโรงแรม จำนวนที่นั่งจริงจะเปลี่ยนไปตามขนาดเวที ซุ้มถ่ายภาพ และทางเดินของคู่บ่าวสาว",
  options: [
    {
      title: "งานหมั้นเล็ก ๆ ในครอบครัว",
      description:
        "หากมีแขกประมาณ 30 คนและอยากรับประทานอาหารร่วมกันหลังสวมแหวน ห้องเฮ (Hay) รองรับโต๊ะจีนได้ถึง 40 คน ลองขอผังที่เผื่อพื้นที่ให้ผู้ใหญ่นั่งร่วมพิธีและถ่ายภาพครอบครัวด้วย",
      link: { label: "ดูสถานที่จัดงานหมั้น", href: "/wedding-venues/engagement-ceremony" },
    },
    {
      title: "งานแต่ง 100–200 คน",
      description:
        "ถ้ามีแขก 150 คน ห้องบอลรูม 2 รองรับได้ทั้งบุฟเฟต์และโต๊ะจีน สำหรับแขก 200 คน ลองเปรียบเทียบโต๊ะจีนในห้องบอลรูม 2 กับบุฟเฟต์ในห้องบอลรูม 1 ก่อนเลือกเมนูและขนาดเวที",
      link: { label: "ดูพิธียกน้ำชาและโต๊ะจีน", href: "/wedding-venues/chinese-wedding" },
    },
    {
      title: "งานเลี้ยงฉลองในแกรนด์บอลรูม",
      description:
        "สำหรับงานแต่ง 500 คนขึ้นไป แกรนด์บอลรูมขนาด 1,637 ตร.ม. รองรับบุฟเฟต์ได้สูงสุด 600 คน หรือโต๊ะจีน 1,000 คน หากมีวงดนตรีหรือฟลอร์เต้นรำ ควรขอผังที่จัดวางอุปกรณ์แล้วก่อนสรุปจำนวนแขก",
      link: { label: "ดูความจุห้องจัดเลี้ยง", href: "/meeting-events#room-capacities" },
    },
  ],
  briefTitle: "ขอราคาแพ็กเกจงานแต่งในภูเก็ต",
  briefItems: [
    "วันที่ต้องการจัดงาน วันที่สำรอง และจำนวนแขกของแต่ละช่วง",
    "ลำดับพิธี เวลาเริ่มงาน และรูปแบบอาหารที่ต้องการ",
    "งบประมาณคร่าว ๆ รวมถึงงานตกแต่ง ดนตรี และผู้ให้บริการภายนอก",
    "จำนวนห้องพัก ข้อจำกัดด้านอาหาร และความต้องการด้านการเข้าถึงของแขก",
  ],
  questionsTitle: "คำถามเกี่ยวกับการจัดงานแต่งงาน",
  questions: [
    {
      question: "จัดงานแต่งเช้าเลี้ยงเที่ยงที่โรงแรมได้ไหม?",
      answer:
        "ได้ แจ้งฤกษ์เริ่มพิธี เวลาที่ต้องการเสิร์ฟอาหาร และจำนวนแขกแต่ละช่วง ทีมงานจะช่วยดูว่าควรใช้ห้องเดิมหรือแยกห้องพิธีและห้องจัดเลี้ยง เพื่อให้แขกย้ายโต๊ะได้สะดวก",
    },
    {
      question: "ราคาแพ็กเกจงานแต่งงานขึ้นอยู่กับอะไรบ้าง?",
      answer:
        "ราคาขึ้นอยู่กับวันจัดงาน จำนวนแขก รูปแบบพิธีและเมนู เมื่อเทียบแพ็กเกจ ให้ขอราคาสุทธิที่แยกค่าอาหารต่อโต๊ะหรือต่อคน ค่าห้อง ดอกไม้ แสงเสียง ภาษีและค่าบริการ พร้อมสอบถามยอดใช้จ่ายขั้นต่ำ",
    },
    {
      question: "นัดชมห้องจัดงานก่อนตัดสินใจได้อย่างไร?",
      answer:
        "ส่งแบบฟอร์มสอบถามพร้อมวันที่สะดวกและจำนวนแขกโดยประมาณ ทีมงานจะช่วยประสานเวลานัดชมและแนะนำห้องที่ตรงกับรูปแบบงาน",
    },
  ],
  links: [
    { label: "สอบถามและขอใบเสนอราคางานแต่งงาน", href: "#wedding-inquiry" },
    { label: "ดูพิธีแต่งงานแบบไทยและรดน้ำสังข์", href: "/wedding-venues/thai-wedding" },
    { label: "ดูห้องพักและห้องสวีท", href: "/rooms-suites" },
  ],
};

export const THAI_MEETING_PLANNING_GUIDE: VenuePlanningGuideData = {
  id: "meeting-planning",
  label: "วางแผนประชุมและสัมมนา",
  title: "เลือกห้องประชุมในภูเก็ตสำหรับ 10 ถึง 2,300 คน",
  introduction:
    "เริ่มจากกิจกรรมที่ใช้พื้นที่มากที่สุด เช่น การนั่งทำงานที่โต๊ะ การแบ่งกลุ่ม หรือการฟังบรรยาย แล้วเทียบจำนวนคนกับผังห้องด้านล่าง หากต้องมีเวทีหรือบูธ ให้ทีมงานยืนยันจำนวนที่นั่งอีกครั้ง",
  options: [
    {
      title: "ห้องประชุมขนาดเล็ก 10–20 คน",
      description:
        "ประชุมผู้บริหาร 10 คน เลือกห้องสิเหร่ (Si-Rea) แบบบอร์ดรูมได้ หากมี 20 คน ห้องนาคา (Nakha) จัดได้ทั้งแบบโต๊ะประชุมและรูปตัวยู เหมาะสำหรับการหารือที่ทุกคนต้องมองเห็นกัน",
      link: { label: "วางแผนประชุมองค์กร", href: "/meeting-events/corporate-conference" },
    },
    {
      title: "ห้องอบรม 50–100 คน",
      description:
        "จัดอบรม 50 คนพร้อมโต๊ะเขียนงาน ลองดูห้องรายา (Raya) ซึ่งรองรับแบบห้องเรียนได้ 80 คน หากเพิ่มเป็น 100 คน ห้องบอลรูม 2 จัดแบบห้องเรียนได้ 140 คน ส่วนห้องรายาจัดแบบเธียเตอร์ได้ 180 คน",
      link: { label: "ดูห้องสัมมนาและฝึกอบรม", href: "/meeting-events/seminar-workshop" },
    },
    {
      title: "ห้องประชุมใหญ่ 300 คนขึ้นไป",
      description:
        "ห้องบอลรูม 1 รองรับ 300 คนแบบห้องเรียน หรือ 500 คนแบบเธียเตอร์ สำหรับการประชุมใหญ่ แกรนด์บอลรูมรองรับได้สูงสุด 800 คนแบบห้องเรียน หรือ 2,300 คนแบบเธียเตอร์",
      link: { label: "ดูแผนผังห้องประชุม", href: "/meeting-events#floor-plan" },
    },
  ],
  briefTitle: "ขอราคาแพ็กเกจประชุมในภูเก็ต",
  briefItems: [
    "วันจัดงาน เวลาเริ่มและเลิกงาน จำนวนผู้เข้าร่วม และกำหนดการ",
    "รูปแบบที่นั่ง เวที พื้นที่จัดแสดง และจำนวนห้องประชุมย่อย",
    "จอ ไมโครโฟน การเชื่อมต่อสำหรับนำเสนอ และความต้องการด้านเทคนิค",
    "มื้ออาหาร เบรกกาแฟ ข้อจำกัดด้านอาหาร และจำนวนห้องพัก",
  ],
  questionsTitle: "คำถามเกี่ยวกับห้องประชุมและงานอีเวนต์",
  questions: [
    {
      question: "เช่าห้องประชุมครึ่งวันหรือเต็มวัน ควรแจ้งอะไรบ้าง?",
      answer:
        "ระบุเวลาเข้าจัดห้อง เวลาเริ่มและจบงาน จำนวนผู้เข้าร่วม และช่วงพักที่ต้องการ หากกำหนดการยังปรับได้ ขอให้ทีมงานเปรียบเทียบราคาครึ่งวันกับเต็มวันโดยใช้ผังที่นั่งและรายการอุปกรณ์เดียวกัน",
    },
    {
      question: "จัดงานประชุม 1,000 หรือ 1,500 คนในภูเก็ตได้ไหม?",
      answer:
        "แกรนด์บอลรูมรองรับได้ทั้งสองขนาดเมื่อจัดเก้าอี้แบบเธียเตอร์ หากทุกคนต้องใช้โต๊ะเรียน ผังห้องเรียนรองรับได้สูงสุด 800 คน ควรแจ้งขนาดเวทีและจุดติดตั้งจอให้ทีมงานตรวจสอบก่อนจอง",
    },
    {
      question: "มีที่จอดรถทัวร์สำหรับผู้เข้าร่วมประชุมไหม?",
      answer:
        "ที่จอดรถ 350 คันเป็นจำนวนสำหรับรถยนต์ หากเดินทางด้วยรถทัวร์ โปรดแจ้งจำนวนรถ ขนาด และเวลาเข้าออก เพื่อให้ทีมงานยืนยันจุดรับส่งและพื้นที่จอดสำหรับวันงาน",
    },
    {
      question: "มีอุปกรณ์สำหรับนำเสนอและระบบเสียงหรือไม่?",
      answer:
        "โรงแรมมีบริการจอ โปรเจกเตอร์ ไมโครโฟน และระบบเสียง แจ้งรายการที่ต้องใช้ให้ทีมงานตรวจสอบว่าเหมาะกับห้องที่เลือกและรวมอยู่ในใบเสนอราคาหรือไม่",
    },
    {
      question: "ขอราคาแพ็กเกจสัมมนาพร้อมที่พักได้ไหม?",
      answer:
        "ระบุจำนวนผู้เข้าร่วม ช่วงพักเบรก มื้ออาหาร วันเข้าพัก และจำนวนห้องพักในแบบฟอร์ม ขอให้ทีมงานแยกราคาค่าห้องประชุม อุปกรณ์ อาหาร ที่พัก และภาษีเพื่อเปรียบเทียบได้ง่าย",
    },
  ],
  links: [
    { label: "ขอใบเสนอราคาห้องประชุมและงานอีเวนต์", href: "#event-inquiry" },
    { label: "เปรียบเทียบความจุห้องประชุม", href: "#room-capacities" },
    { label: "สถานที่จัดงาน Team Building ในภูเก็ต", href: "/meeting-events/team-building" },
    { label: "ดูห้องจัดเลี้ยงและงานเลี้ยงรุ่น", href: "/meeting-events/gala-dinner-award" },
    { label: "จัดงานเลี้ยงบริษัท", href: "/meeting-events/company-party-celebration" },
  ],
};
