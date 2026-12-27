const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const manifestPath = path.join(root, "android", "app", "src", "main", "AndroidManifest.xml");
if (!fs.existsSync(manifestPath)) {
  throw new Error("Android manifest not found. Run 'npx cap add android' first.");
}

let manifest = fs.readFileSync(manifestPath, "utf8");
const permissions = [
  "android.permission.RECORD_AUDIO",
  "android.permission.MODIFY_AUDIO_SETTINGS"
];
for (const permission of permissions) {
  if (!manifest.includes(permission)) {
    manifest = manifest.replace(
      "</manifest>",
      `    <uses-permission android:name="${permission}" />\n</manifest>`
    );
  }
}
fs.writeFileSync(manifestPath, manifest);

const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const versionCode = packageJson.androidVersionCode;
if (!Number.isInteger(versionCode) || versionCode < 1) {
  throw new Error("package.json must contain a positive integer androidVersionCode.");
}

const buildGradlePath = path.join(root, "android", "app", "build.gradle");
let buildGradle = fs.readFileSync(buildGradlePath, "utf8");
if (!/versionCode\s+\d+/.test(buildGradle) || !/versionName\s+"[^"]*"/.test(buildGradle)) {
  throw new Error("Android build.gradle is missing versionCode or versionName.");
}
buildGradle = buildGradle
  .replace(/versionCode\s+\d+/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"[^"]*"/, `versionName "${packageJson.version}"`);
fs.writeFileSync(buildGradlePath, buildGradle);

console.log(`Configured Android permissions and version ${packageJson.version} (${versionCode}).`);
