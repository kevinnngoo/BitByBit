// Renders the PWA / home-screen icons from the BitByBit mark.
// Usage: node scripts/generate-icons.mjs  (needs Playwright's Chromium)
import { chromium } from "playwright";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BG = "#17191e"; // --panel graphite (DESIGN.md)
const BIT = "#4fdcaa";
const cells = [[0, 2, 0.35], [1, 2, 0.35], [2, 2, 0.35], [1, 1, 0.65], [2, 1, 0.65], [2, 0, 1]];

/** `inset` is the fraction of the canvas the mark occupies; `radius` rounds the background. */
function svg(size, { inset, radius }) {
  const mark = size * inset;
  const unit = mark / 22;
  const off = (size - mark) / 2;
  const rects = cells
    .map(([x, y, o]) => `<rect x="${off + x * 8 * unit}" y="${off + y * 8 * unit}" width="${6 * unit}" height="${6 * unit}" rx="${1.5 * unit}" fill="${BIT}" opacity="${o}"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${size * radius}" fill="${BG}"/>${rects}</svg>`;
}

const targets = [
  { file: "public/icons/icon-192.png", size: 192, inset: 0.62, radius: 0.22 },
  { file: "public/icons/icon-512.png", size: 512, inset: 0.62, radius: 0.22 },
  // Maskable: full-bleed background, mark inside the 80% safe zone.
  { file: "public/icons/icon-maskable-512.png", size: 512, inset: 0.5, radius: 0 },
  // iOS rounds the corners itself.
  { file: "src/app/apple-icon.png", size: 180, inset: 0.58, radius: 0 },
];

// Set CHROMIUM_PATH to use a specific Chrome/Chromium binary.
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ deviceScaleFactor: 1 });
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg(t.size, t)}</body></html>`);
  await page.locator("svg").screenshot({ path: path.join(root, t.file), omitBackground: true });
  console.log("wrote", t.file);
}
await browser.close();
