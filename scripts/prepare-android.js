const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");
const webFiles = ["index.html", "app.js", "crops.js", "styles.css"];

fs.mkdirSync(output, { recursive: true });
for (const file of webFiles) {
  fs.copyFileSync(path.join(root, file), path.join(output, file));
}

console.log(`Prepared ${webFiles.length} web files in ${path.relative(root, output)}/.`);
