// Renders the Android launcher icons from icons/icon.svg (run again if the icon changes).
// Usage: node scripts/android-icons.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const svg = fs.readFileSync(path.join(ROOT, 'icons', 'icon.svg'), 'utf8');
const defs = (svg.match(/<defs>[\s\S]*?<\/defs>/) || [''])[0];
const bgRect = /<rect width="512" height="512" rx="112" fill="url\(#g\)"\/>/;
if (!bgRect.test(svg)) throw new Error('icons/icon.svg changed: update the background match in this script');
const art = svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(defs, '').replace(bgRect, '');

// Classic icon (Android 7): the whole rounded square.
const legacy = svg;
// Adaptive icon (Android 8+), 108 x 108 dp: a full-bleed gradient behind the face.
const background = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${defs}<rect width="108" height="108" fill="url(#g)"/></svg>`;
// The face is scaled to 66 dp, the part every launcher mask (circle, squircle, ...) always shows.
const foreground = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108">${defs}<g transform="translate(21 21) scale(${66 / 512})">${art}</g></svg>`;

// Themed icon (Android 13+): one colour, so the face is a shape with the eyes and smile cut out.
const monochrome = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><defs><mask id="m">
  <g fill="#fff"><path d="M256 120 C356 120 392 210 388 286 C384 370 326 404 256 404 C186 404 128 370 124 286 C120 210 156 120 256 120 Z"/>
  <path d="M150 210 L160 110 L232 160 Z M362 210 L352 110 L280 160 Z"/><path d="M380 92 l10 22 24 4 -18 16 4 24 -20 -12 -20 12 4 -24 -18 -16 24 -4z"/></g>
  <g fill="#000"><circle cx="210" cy="266" r="22"/><circle cx="306" cy="266" r="22"/></g>
  <path d="M226 318 Q256 350 286 318" stroke="#000" stroke-width="14" fill="none" stroke-linecap="round"/></mask></defs>
  <g transform="translate(21 21) scale(${66 / 512})"><rect width="512" height="512" fill="#000" mask="url(#m)"/></g></svg>`;

const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const render = async (markup, px, file) => {
    await page.setViewportSize({ width: px, height: px });
    await page.setContent(`<html><body style="margin:0;background:transparent">${markup.replace('<svg ', `<svg width="${px}" height="${px}" `)}</body></html>`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    await page.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: px, height: px } });
  };
  for (const [d, k] of Object.entries(DENSITIES)) {
    const dir = path.join(RES, `mipmap-${d}`);
    await render(legacy, 48 * k, path.join(dir, 'ic_launcher.png'));
    await render(background, 108 * k, path.join(dir, 'ic_launcher_background.png'));
    await render(foreground, 108 * k, path.join(dir, 'ic_launcher_foreground.png'));
    await render(monochrome, 108 * k, path.join(dir, 'ic_launcher_monochrome.png'));
  }
  // a preview of the adaptive icon under a circle mask, for checking by eye
  await page.setViewportSize({ width: 432, height: 432 });
  await page.setContent(`<html><body style="margin:0;background:#ddd"><div style="width:432px;height:432px;border-radius:50%;overflow:hidden;position:relative">
    ${background.replace('<svg ', '<svg width="432" height="432" style="position:absolute" ')}${foreground.replace('<svg ', '<svg width="432" height="432" style="position:absolute" ')}</div></body></html>`);
  if (process.argv[2]) await page.screenshot({ path: process.argv[2] });
  if (process.argv[3]) await render(monochrome.replace('fill="#000" mask', 'fill="#5b3fd9" mask'), 432, process.argv[3]);
  await browser.close();
  console.log('Icons written to', path.relative(ROOT, RES));
})();
