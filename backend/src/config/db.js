const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is missing. Copy .env.example to .env and configure MongoDB.");

  mongoose.set("strictQuery", true);
  mongoose.connection.on("disconnected", () => console.warn("MongoDB connection lost."));
  mongoose.connection.on("reconnected", () => console.log("MongoDB reconnected."));
  mongoose.connection.on("error", (error) => console.error("MongoDB error:", error.message));

  try {
    const connection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: Number(process.env.MONGODB_TIMEOUT_MS || 10000),
      autoIndex: true
    });
    console.log(`MongoDB connected: ${connection.connection.host}/${connection.connection.name}`);
    return connection;
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    throw error;
  }
}

module.exports = connectDB;
