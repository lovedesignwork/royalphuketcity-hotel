import { brands } from './line-message.mjs';

export const assetBase =
  'https://crhzxvbubvyachauomlx.supabase.co/storage/v1/object/public/line-brand-assets';
export const listings = {
  hotel: ['Royal Phuket City Hotel', 'https://share.google/uDjMTxYIxTPOd7tJR'],
  twist: ['TWIST Rooftop Restaurant & Bar', 'https://share.google/P7M6yj0hyRpN1RD2l'],
  yanlong: ['Yan Long Phuket - An Authentic Chinese Restaurant', 'https://share.google/l4Ky8iaTXKJxlRh3y'],
};
// The three verified entries in the signed-in Business Profile Manager. Confirm them
// again against the owner's API response before installing an account notification.
export const managedProfiles = {
  hotel: { profile: '5250094823292196965', cid: '9054569734171934035' },
  twist: { profile: '13511211254530070771', cid: '13509969553909925190' },
  yanlong: { profile: '17253985845429650711', cid: '12433715973981007128' },
};
export function matchesManagedProfile(brand, location) {
  const expected = managedProfiles[brand];
  if (!expected || !location.place_id || location.title !== listings[brand][0]) return false;
  const cid = location.maps ? new URL(location.maps).searchParams.get('cid') : null;
  if (cid && cid !== expected.cid) return false;
  return location.location === 'locations/' + expected.profile || cid === expected.cid;
}
const text = (value, size = 'sm', attributes = {}) => ({
  type: 'text',
  text: value,
  wrap: true,
  size,
  color: '#242929',
  ...attributes,
});
const box = (contents, attributes = {}) => ({ type: 'box', layout: 'vertical', contents, ...attributes });
const bytes = (value) => new TextEncoder().encode(JSON.stringify(value)).length;

// Carry separators into the next slice or the previous one. Never trim or normalize review text.
export function splitReview(value, capacity = 420) {
  const result = [];
  while (value.length > capacity) {
    let cut = capacity;
    if (/[\uD800-\uDBFF]/u.test(value[cut - 1])) cut--;
    const prefix = value.slice(0, cut);
    const boundary = [...prefix.matchAll(/\n+|[.!?。！？](?:\s+|$)|\s+/gu)]
      .map((match) => match.index + match[0].length)
      .filter((end) => end >= capacity / 2)
      .at(-1);
    if (boundary) cut = boundary;
    else {
      const words = new Intl.Segmenter('und', { granularity: 'word' }).segment(value.slice(0, cut + 24));
      const wordEnd = [...words]
        .map((w) => w.index)
        .filter((i) => i >= capacity / 2 && i <= cut)
        .at(-1);
      const graphemes = new Intl.Segmenter('und', { granularity: 'grapheme' }).segment(
        value.slice(0, cut + 24),
      );
      cut =
        wordEnd ||
        [...graphemes]
          .map((g) => g.index)
          .filter((i) => i > 0 && i <= cut)
          .at(-1) ||
        cut;
    }
    result.push(value.slice(0, cut));
    value = value.slice(cut);
  }
  if (value.length) result.push(value);
  return result;
}

export function reviewPushes(brandKey, review, translation, mode = 'review') {
  if (!Object.hasOwn(listings, brandKey)) throw Error('Unknown review brand');
  const brand = brands[brandKey];
  const sections = [];
  if (mode === 'translation' || translation?.englishOnly === false)
    sections.push(['English translation', translation.english]);
  if (mode !== 'translation')
    sections.push([
      review.comment && !translation?.englishOnly ? 'Original' : null,
      review.comment || 'No written review.',
    ]);
  const parts = sections.flatMap(([label, value]) => splitReview(value).map((content) => [label, content]));
  const pages =
    sections.reduce((n, [, value]) => n + value.length, 0) <= 420 ? [sections] : parts.map((p) => [p]);
  const created = new Date(review.createTime);
  const local = { timeZone: 'Asia/Bangkok' };
  const date = created.toLocaleDateString('en-GB', { ...local, dateStyle: 'medium' });
  const time = created.toLocaleTimeString('en-GB', { ...local, timeStyle: 'short' });
  const title = mode === 'translation' ? 'Google review translation' : 'New Google review';
  const bubbles = pages.map((page, index) => ({
    type: 'bubble',
    size: 'mega',
    header: box(
      [
        box([
          {
            type: 'image',
            url: assetBase + '/' + brandKey + '.png',
            size: brandKey === 'yanlong' ? '146px' : '112px',
            align: 'start',
            aspectRatio: brandKey === 'hotel' ? '5:2' : '9:2',
            aspectMode: 'fit',
          },
          ...(mode === 'translation' ? [text(title, 'xs', { color: '#FFFFFF', weight: 'bold' })] : []),
        ], { flex: 1, spacing: 'sm' }),
        box([
          text(review.rating + ' / 5', 'xl', { align: 'end', weight: 'bold', color: '#FFFFFF' }),
          {
            type: 'image',
            url: assetBase + '/review-stars-' + review.rating + '.png',
            size: '88px',
            aspectRatio: '11:2',
            aspectMode: 'fit',
            align: 'end',
          },
        ], { width: '88px', spacing: 'xs' }),
      ],
      { layout: 'horizontal', alignItems: 'center', backgroundColor: brand.color, paddingAll: '16px', spacing: 'md' },
    ),
    body: box(
      [
        box([
          text(review.reviewer || 'Anonymous', '15.2px', { weight: 'bold', flex: 1 }),
          box([
            text(date, 'xs', { color: '#52605E', align: 'end' }),
            text(time, 'xs', { color: '#52605E', align: 'end' }),
          ], { width: '88px' }),
        ], { layout: 'horizontal', alignItems: 'center', spacing: 'md' }),
        ...page.map(([label, content]) =>
          box([...(label ? [text(label, 'xs', { color: brand.color, weight: 'bold' })] : []), text(content)], {
            backgroundColor: brand.tint,
            paddingAll: '12px',
            spacing: 'sm',
          }),
        ),
        ...(pages.length > 1
          ? [text('Card ' + (index + 1) + ' of ' + pages.length, 'xs', { color: '#52605E' })]
          : []),
      ],
      { paddingAll: '16px', spacing: 'sm' },
    ),
  }));
  const carousels = [];
  let batch = [];
  for (const bubble of bubbles) {
    if (bytes(bubble) > 30000) throw Error('Review bubble exceeds LINE limit');
    if (batch.length === 12 || bytes({ type: 'carousel', contents: [...batch, bubble] }) > 50000) {
      carousels.push(batch);
      batch = [];
    }
    batch.push(bubble);
  }
  if (batch.length) carousels.push(batch);
  const messages = carousels.map((cards) => ({
    type: 'flex',
    altText:
      (review.fictional ? 'Sample · ' : '') + brand.senderName + ' · ' + title + ' · ' + review.rating + '/5',
    sender: { name: brand.senderName, iconUrl: assetBase + '/' + brandKey + '-avatar.png' },
    contents: cards.length === 1 ? cards[0] : { type: 'carousel', contents: cards },
  }));
  const pushes = [];
  for (let i = 0; i < messages.length; i += 5) pushes.push(messages.slice(i, i + 5));
  return pushes;
}
