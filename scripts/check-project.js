const fs = require("fs");
const path = require("path");
const files = [];
function walk(dir) {
  for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, item.name);
    if (item.isDirectory() && !["node_modules", ".git"].includes(item.name)) walk(full);
    else if (item.isFile() && item.name.endsWith(".js")) files.push(full);
  }
}
walk(path.resolve(__dirname, "..", "backend"));
for (const file of files) {
  try { new Function(fs.readFileSync(file, "utf8")); }
  catch (error) { console.error(`Syntax error in ${file}: ${error.message}`); process.exitCode = 1; }
}
if (!process.exitCode) console.log(`Project check passed: ${files.length} backend JavaScript files parsed.`);
