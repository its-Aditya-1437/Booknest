const path = require("path");
require("dotenv").config({ path: path.resolve(__dirname, "../../.env") });

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const app = require("./app");
const connectDB = require("./config/db");
const os = require("os");
const User = require("./models/User");
const Book = require("./models/Book");
const { seedBooks } = require("./utils/seedBooks");

const PORT = Number(process.env.PORT || 5000);
const HOST = process.env.HOST || "0.0.0.0"; // 0.0.0.0 = reachable from phones/tablets/PCs on the same network

function lanUrls() {
  return Object.values(os.networkInterfaces()).flat()
    .filter((i) => i && i.family === "IPv4" && !i.internal)
    .map((i) => `http://${i.address}:${PORT}`);
}

async function autoSeed() {
  if (process.env.AUTO_SEED === "false") return;
  const count = await Book.estimatedDocumentCount();
  if (count < 50) await seedBooks();
}

async function ensureAdminAccount() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Library Administrator";
  if (!email && !password) return;
  if (!email || !password || password.length < 10) {
    throw new Error("Set both ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters), or leave both empty.");
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
      console.log(`Admin role enabled for ${email}.`);
    } else {
      console.log(`Admin account ready: ${email}`);
    }
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({ name, email, password: passwordHash, role: "admin" });
  console.log(`Admin account created: ${email}`);
}

async function startServer() {
  try {
    await connectDB();
    await ensureAdminAccount();
    await autoSeed();
    const server = app.listen(PORT, HOST, () => {
      console.log(`Library Management System running at http://localhost:${PORT}`);
      lanUrls().forEach((u) => console.log(`Open on other devices (same Wi-Fi): ${u}`));
      console.log(`Database health: http://localhost:${PORT}/api/health`);
    });

    const shutdown = async (signal) => {
      console.log(`${signal} received. Shutting down gracefully...`);
      server.close(async () => {
        await mongoose.connection.close();
        process.exit(0);
      });
    };
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
}

startServer();
