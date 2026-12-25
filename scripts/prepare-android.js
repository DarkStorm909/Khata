const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");
const webFiles = ["index.html", "app.js", "crops.js", "styles.css", "assets/icon-only.svg"];

for (const file of webFiles) {
  const destination = path.join(output, file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(root, file), destination);
}

console.log(`Prepared ${webFiles.length} web files in ${path.relative(root, output)}/.`);
