// Builds web-ready images from assets-src/ into public/img/.
// Run: npm run images (also runs before every build).
import sharp from "sharp";
import { mkdir } from "node:fs/promises";

const SRC = "assets-src";
const OUT = "public/img";
await mkdir(OUT, { recursive: true });

const jobs = [];

// Portrait for the hero: the white studio background becomes transparent, so the loop
// passes behind David instead of showing through him. Near-white pixels fade out smoothly.
const { data, info } = await sharp(`${SRC}/david-portrait.jpg`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) {
  const lightest = Math.min(data[i], data[i + 1], data[i + 2]);
  data[i + 3] = Math.max(0, Math.min(255, (252 - lightest) * 12));
}
const cutout = sharp(data, { raw: info }).png();
const cutoutBuf = await cutout.toBuffer();
for (const w of [420, 640, 900]) {
  const img = sharp(cutoutBuf).resize({ width: w });
  jobs.push(img.clone().webp({ quality: 80, alphaQuality: 90 }).toFile(`${OUT}/david-portrait-${w}.webp`));
  jobs.push(img.clone().png({ compressionLevel: 9, palette: true, quality: 90 }).toFile(`${OUT}/david-portrait-${w}.png`));
}

// Open Graph image (1200x630): headshot on the left of a white card, with name and role on the
// right. The text is a pre-rendered transparent layer (og-text.png), so every machine, CI included,
// produces the same image regardless of installed fonts.
const ogBase = await sharp(`${SRC}/david-headshot.jpg`)
  .resize(630, 630)
  .extend({ left: 0, right: 570, background: "#ffffff" })
  .png()
  .toBuffer();
jobs.push(
  sharp(ogBase)
    .composite([{ input: `${SRC}/og-text.png`, top: 0, left: 0 }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(`${OUT}/og.jpg`),
);

// Wellness Home Care: live home page hero, desktop (2560x1600 capture) and phone (1170x2532).
for (const w of [640, 960, 1280]) {
  jobs.push(
    sharp(`${SRC}/wellness-home-desktop.png`)
      .resize({ width: w })
      .webp({ quality: 80 })
      .toFile(`${OUT}/wellness-home-${w}.webp`),
  );
}
// Usage dashboard demo: summary view, desktop capture (1280x800).
for (const w of [640, 960, 1280]) {
  jobs.push(sharp(`${SRC}/demo-dashboard-desktop.png`).resize({ width: w }).webp({ quality: 82 }).toFile(`${OUT}/demo-dashboard-${w}.webp`));
}
// Griot & Grits: live home page hero, desktop capture (2560x1600).
for (const w of [640, 960, 1280]) {
  jobs.push(sharp(`${SRC}/griot-home-desktop.png`).resize({ width: w }).webp({ quality: 78 }).toFile(`${OUT}/griot-home-${w}.webp`));
}
jobs.push(
  sharp(`${SRC}/wellness-home-mobile.png`)
    .extract({ left: 0, top: 0, width: 1170, height: 2100 })
    .resize({ width: 390 })
    .webp({ quality: 80 })
    .toFile(`${OUT}/wellness-home-phone.webp`),
);

await Promise.all(jobs);
console.log(`images: ${jobs.length} files written to ${OUT}`);
