import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { assetBase, listings, reviewPushes } from '../supabase/functions/_shared/review-flex.mjs';
import { samples, previewCode } from '../supabase/functions/_shared/review-samples.mjs';

const esc = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const local = (url) => esc(url.replace(assetBase, '/images/line'));
const sizes = { xs: 12, sm: 14, md: 16, lg: 19, xl: 24 };
function render(node) {
  if (node.type === 'image') {
    const alt = node.url.includes('/review-stars-') ? '' : 'Brand logo';
    return `<img alt="${alt}" src="${local(node.url)}" style="width:${node.size};max-width:100%;aspect-ratio:${node.aspectRatio.replace(':', '/')};object-fit:contain;align-self:${node.align === 'end' ? 'flex-end' : 'flex-start'}">`;
  }
  if (node.type === 'text')
    return `<div style="white-space:pre-wrap;flex:${node.flex ?? '0 1 auto'};text-align:${node.align || 'start'};font-size:${node.size.endsWith('px') ? node.size : sizes[node.size] + 'px'};color:${node.color};font-weight:${node.weight === 'bold' ? 700 : 400}">${esc(node.text)}</div>`;
  const gap = { xs: 2, sm: 6, md: 12 }[node.spacing] || 0;
  return `<div class="flexbox" style="flex-direction:${node.layout === 'horizontal' ? 'row' : 'column'};flex:${node.flex || '0 1 auto'};width:${node.width || 'auto'};align-items:${node.alignItems || 'stretch'};padding:${node.paddingAll || 0};gap:${gap}px;background:${node.backgroundColor || 'transparent'}">${node.contents.map(render).join('')}</div>`;
}
function example(label, brand, identities, messages) {
  return `<section><h2>${esc(label)}</h2><div class="chat">${messages
    .map((m) => {
      const cards = m.contents.type === 'bubble' ? [m.contents] : m.contents.contents;
      return `<div class="sender"><img alt="" src="${local(m.sender.iconUrl)}"><span>${esc(m.sender.name)}<small>${esc(identities.find((i) => i.brand === brand)?.bot_name || 'Bot pending verification')}</small></span></div>
    <div class="strip" ${cards.length > 1 ? 'tabindex="0" role="region" aria-label="Swipeable review cards"' : ''}>${cards.map((c) => `<article>${render(c.header)}${render(c.body)}</article>`).join('')}</div>`;
    })
    .join('')}</div></section>`;
}
async function html(selected) {
  const nav = [
    ['all', 'Overview'],
    ['hotel', 'Royal Phuket City'],
    ['twist', 'TWIST Rooftop'],
    ['yanlong', 'Yan Long'],
  ];
  let identities = [];
  try {
    identities = JSON.parse(
      await readFile(new URL('../.secrets/gbp-preview-identities.json', import.meta.url), 'utf8'),
    );
  } catch {}
  const historical = selected === 'historical';
  const selectedIds = identities.filter((i) => historical || selected === 'all' || i.brand === selected);
  const destinations = [...new Map(selectedIds.map((i) => [i.destinationRef, i])).values()];
  const destination =
    destinations
      .map(
        (i) =>
          `<strong>${esc(i.group_name)}</strong> · Bot <strong>${esc(i.bot_name)}</strong> · ID reference <code>${esc(i.destinationRef)}</code>`,
      )
      .join('<br>') || 'RPC Notification · Identity check pending';
  const identity = selectedIds[0];
  const code = !historical && selected !== 'all' && identity ? await previewCode(selected, identity) : null;
  const approval = code
    ? code === identity.previewCode
      ? `<p>Preview code <code>${esc(code)}</code></p>`
      : '<p>The local payload differs from the deployment. Refresh verification before approval.</p>'
    : '';
  let cards;
  if (historical) {
    const rows = JSON.parse(await readFile(new URL('../.secrets/gbp-five-payloads.json', import.meta.url), 'utf8'));
    cards = rows.map((r) => {
      if (!selectedIds.some((i) => i.brand === r.brand && i.previewCode === r.previewCode))
        throw Error('Historical preview binding changed');
      return example(listings[r.brand][0], r.brand, identities, r.messages);
    });
  } else {
    cards = samples.map((s) => {
      const brand = selected === 'all' ? s.brand : selected;
      return example(s.label, brand, identities, reviewPushes(brand, s, s.translation).flat());
    });
  }
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Google review alerts · RPC Notification</title><style>
  *{box-sizing:border-box;min-width:0}body{margin:0;background:#f7f6f1;color:#272e2c;font:15px/1.5 Arial,sans-serif;overflow-wrap:anywhere}main{width:min(100% - 2*clamp(12px,4vw,44px),820px);margin:auto;padding:44px 0}
  h1{font:normal clamp(34px,6vw,58px)/1.05 Georgia,serif;letter-spacing:-.04em;margin:0 0 12px}p{margin:6px 0}.intro{color:#515a56}.details{padding:16px 0;border-block:1px solid #c8ccc4;margin:22px 0 10px}nav{display:flex;flex-wrap:wrap;gap:4px 16px;margin-bottom:22px}nav a{color:#394a42;padding:10px 0;text-underline-offset:5px}nav a[aria-current]{font-weight:bold}
  .examples{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 22px;align-items:start}h2{font-size:16px;margin:0 0 8px}.chat{background:#dce4ec;border-radius:16px;padding:14px;max-width:390px}.sender{display:flex;align-items:center;gap:9px;font-size:13px;font-weight:bold;margin-bottom:10px}.sender img{width:34px;height:34px;border-radius:50%}small{display:block;font-weight:normal;color:#4e5b65}.strip{display:flex;align-items:stretch;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:6px}.strip:focus-visible,a:focus-visible{outline:3px solid #165477;outline-offset:2px}article{background:white;flex:0 0 min(90%,300px);border-radius:12px;scroll-snap-align:start}article:only-child{flex-basis:min(100%,300px)}article>div:first-child{border-radius:12px 12px 0 0}article>div:last-child{border-radius:0 0 12px 12px}.flexbox{display:flex;flex-direction:column}footer{margin-top:30px;border-top:1px solid #c8ccc4;padding-top:14px;color:#515a56}
  @media(max-width:640px){.examples{grid-template-columns:minmax(0,1fr)}main{padding-top:26px}}
  </style><main><h1>${historical ? 'Historical review test' : 'Google review alerts'}</h1><p class="intro">${historical ? 'The five most recent reviews selected for each listing.' : 'Fictional reviews for preview approval.'} Dates and times are local to Phuket.</p>
  <p class="details">Intended LINE group ${destination}</p>
  <nav aria-label="Preview brand">${nav.map(([k, name]) => `<a href="/${k === 'all' ? '' : k}" ${selected === k ? 'aria-current="page"' : ''}>${name}</a>`).join('')}</nav>
  ${approval}<div class="examples">${cards.join('')}</div>
  <footer>Swipe or scroll sideways on a multi-card review. LINE controls device fonts, wrapping, bubble height, sender attribution and notification previews. Opening this preview sends no messages.</footer></main></html>`;
}
http
  .createServer(async (req, res) => {
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    const asset = /^\/images\/line\/((?:(?:hotel|twist|yanlong)(?:-avatar)?|review-stars-[1-5])\.png)$/.exec(path);
    if (req.method !== 'GET') {
      res.writeHead(405);
      return res.end();
    }
    if (asset) {
      try {
        const data = await readFile(new URL('../public/images/line/' + asset[1], import.meta.url));
        res.writeHead(200, { 'Content-Type': 'image/png' });
        return res.end(data);
      } catch {
        res.writeHead(404);
        return res.end();
      }
    }
    const brand = path.slice(1) || 'all';
    if (brand !== 'all' && brand !== 'historical' && !Object.hasOwn(listings, brand)) {
      res.writeHead(404);
      return res.end();
    }
    try {
      const page = await html(brand);
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(page);
    } catch {
      res.writeHead(503);
      res.end('Preview unavailable');
    }
  })
  .listen(3017, '127.0.0.1', () => console.log('Google review preview http://127.0.0.1:3017/'));
