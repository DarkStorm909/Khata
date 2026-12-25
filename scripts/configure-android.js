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
console.log("Configured Android microphone permissions.");
