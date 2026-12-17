import { reviewPushes } from './review-flex.mjs';

const original = '我们到的时候刚好日落。服务员帮我们把椅子挪到窗边，还记得我们点的茶。';
const english =
  'We arrived just as the sun was setting. Our server helped move our chairs to the window and remembered which tea we had ordered.';
const sections = [
  [original, english],
  [
    '第一道菜是热汤，味道清淡。我母亲问汤里有没有花生，服务员先去厨房问清楚，再回来告诉我们。',
    'The first course was a light soup. My mother asked whether it contained peanuts. Our server checked with the kitchen before answering.',
  ],
  [
    '后来下了一阵雨，我们慢慢喝完了茶。窗外的灯一盏一盏亮起来，没有人催我们结账。',
    'It rained for a while and we took our time finishing the tea. The lights outside came on one by one, and nobody rushed us to pay.',
  ],
  [
    '我们喜欢安静的角落。离开时，服务员还提醒我们带上放在椅背上的小外套。',
    'We liked our quiet corner. As we were leaving, our server reminded us to take the little jacket we had left on the back of a chair.',
  ],
];
export const samples = [
  {
    label: 'Short English',
    brand: 'hotel',
    reviewer: 'Alex Morgan',
    rating: 5,
    comment: 'Our room was quiet, and breakfast was still hot when we came down late.',
    translation: { englishOnly: true },
  },
  {
    label: 'Short bilingual',
    brand: 'twist',
    reviewer: 'Mali S.',
    rating: 4,
    comment: 'วิวตอนเย็นสวยมาก ขอบคุณคุณนกที่ช่วยย้ายโต๊ะให้เรา\n\nThe ginger drink was my favourite.',
    translation: {
      englishOnly: false,
      english:
        'The evening view was beautiful. Thank you to Nok for helping us move tables.\n\nThe ginger drink was my favourite.',
    },
  },
  {
    label: 'Long bilingual',
    brand: 'yanlong',
    reviewer: 'Lin Chen',
    rating: 5,
    comment: sections.map((x) => x[0]).join('\n\n'),
    translation: { englishOnly: false, english: sections.map((x) => x[1]).join('\n\n') },
  },
  {
    label: 'Rating only',
    brand: 'hotel',
    reviewer: null,
    rating: 4,
    comment: '',
    translation: { englishOnly: true },
  },
].map((sample) => ({ ...sample, fictional: true, createTime: '2026-11-24T11:35:00Z' }));
export function samplePayloads(brand) {
  return samples.map((sample) => reviewPushes(brand, sample, sample.translation));
}
export async function previewCode(brand, identity) {
  const material = JSON.stringify([
    brand,
    identity.bot_name,
    identity.group_name,
    identity.destinationRef,
    samplePayloads(brand),
  ]);
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(material)));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 24);
}
