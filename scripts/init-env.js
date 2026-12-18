const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const root = path.resolve(__dirname, "..");
const target = path.join(root, ".env");
const example = path.join(root, ".env.example");
if (!fs.existsSync(target)) {
  let contents = fs.readFileSync(example, "utf8");
  contents = contents.replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(48).toString("hex")}`);
  fs.writeFileSync(target, contents, { mode: 0o600 });
  console.log("Created .env and generated a unique JWT secret.");
} else {
  console.log("Existing .env preserved.");
}
