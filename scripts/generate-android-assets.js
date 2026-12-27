const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const sourcePath = path.join(root, "assets", "icon-only.svg");
const resPath = path.join(root, "android", "app", "src", "main", "res");

const densities = [
  { name: "ldpi", legacy: 36, adaptive: 81 },
  { name: "mdpi", legacy: 48, adaptive: 108 },
  { name: "hdpi", legacy: 72, adaptive: 162 },
  { name: "xhdpi", legacy: 96, adaptive: 216 },
  { name: "xxhdpi", legacy: 144, adaptive: 324 },
  { name: "xxxhdpi", legacy: 192, adaptive: 432 }
];

function ensureDirectory(directory) {
  fs.mkdirSync(directory, { recursive: true });
}

async function writePng(filePath, image) {
  ensureDirectory(path.dirname(filePath));
  await image.png().toFile(filePath);
}

async function main() {
  if (!fs.existsSync(resPath)) {
    throw new Error("Android resources not found. Run 'npx cap add android' first.");
  }

  const source = fs.readFileSync(sourcePath, "utf8");
  const artwork = source.match(/<!-- ARTWORK_START -->([\s\S]*?)<!-- ARTWORK_END -->/);
  if (!artwork) {
    throw new Error("The icon source is missing its ARTWORK_START/ARTWORK_END markers.");
  }

  // Keep the adaptive foreground inside Android's central safe zone. The
  // background is supplied separately by the adaptive-icon XML.
  const foregroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <g transform="translate(512 512) scale(0.88) translate(-512 -512)">${artwork[1]}</g>
  </svg>`;

  const icon = await sharp(sourcePath).png().toBuffer();
  const foreground = await sharp(Buffer.from(foregroundSvg)).png().toBuffer();
  const background = await sharp({
    create: { width: 1024, height: 1024, channels: 4, background: "#1F7A3D" }
  }).png().toBuffer();

  for (const density of densities) {
    const directory = path.join(resPath, `mipmap-${density.name}`);
    ensureDirectory(directory);

    const legacy = await sharp(icon).resize(density.legacy, density.legacy).png().toBuffer();
    await writePng(path.join(directory, "ic_launcher.png"), sharp(legacy));

    const circle = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${density.legacy}" height="${density.legacy}"><circle cx="${density.legacy / 2}" cy="${density.legacy / 2}" r="${density.legacy / 2}" fill="#FFFFFF"/></svg>`
    );
    await writePng(
      path.join(directory, "ic_launcher_round.png"),
      sharp(legacy).composite([{ input: circle, blend: "dest-in" }])
    );

    await writePng(
      path.join(directory, "ic_launcher_foreground.png"),
      sharp(foreground).resize(density.adaptive, density.adaptive)
    );
    await writePng(
      path.join(directory, "ic_launcher_background.png"),
      sharp(background).resize(density.adaptive, density.adaptive)
    );
  }

  const adaptiveIcon = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
  const adaptiveDirectory = path.join(resPath, "mipmap-anydpi-v26");
  ensureDirectory(adaptiveDirectory);
  fs.writeFileSync(path.join(adaptiveDirectory, "ic_launcher.xml"), adaptiveIcon);
  fs.writeFileSync(path.join(adaptiveDirectory, "ic_launcher_round.xml"), adaptiveIcon);

  // Reuse the dimensions of Capacitor's generated splash resources so all
  // existing portrait, landscape, and density variants stay in sync.
  const splashIcon = await sharp(icon).resize(720, 720).png().toBuffer();
  const splash = await sharp({
    create: { width: 2732, height: 2732, channels: 4, background: "#F4F8F4" }
  })
    .composite([{ input: splashIcon, gravity: "center" }])
    .png()
    .toBuffer();

  let splashCount = 0;
  for (const entry of fs.readdirSync(resPath, { withFileTypes: true })) {
    if (!entry.isDirectory() || !entry.name.startsWith("drawable")) continue;
    const splashPath = path.join(resPath, entry.name, "splash.png");
    if (!fs.existsSync(splashPath)) continue;
    const { width, height } = await sharp(splashPath).metadata();
    if (!width || !height) throw new Error(`Unable to read splash dimensions: ${splashPath}`);
    await writePng(
      splashPath,
      sharp(splash).resize(width, height, { fit: "cover", position: "center" })
    );
    splashCount += 1;
  }

  console.log(`Generated Khata launcher assets for ${densities.length} Android densities and ${splashCount} splash screens.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
