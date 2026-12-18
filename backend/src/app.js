const express = require("express");
const cors = require("cors");
const path = require("path");

const healthRoutes = require("./routes/healthRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const bookRoutes = require("./routes/bookRoutes");
const borrowingRoutes = require("./routes/borrowingRoutes");
const adminRoutes = require("./routes/adminRoutes");
const eventRoutes = require("./routes/eventRoutes");
const { broadcast } = require("./utils/realtime");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();
const FRONTEND_DIR = path.resolve(__dirname, "../../frontend");
app.set("trust proxy", 1);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Frontend (served by Express, so API and site share one origin)
app.use("/frontend", express.static(FRONTEND_DIR));
app.get("/app", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

// Main website: open http://localhost:5000
app.get("/", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

// Live sync: after any successful write, tell every connected device to refresh.
app.use("/api", (req, res, next) => {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method) && !req.path.startsWith("/auth")) {
    res.on("finish", () => {
      if (res.statusCode < 400) broadcast("change", { scope: req.path.split("/")[1] || "api", method: req.method, at: Date.now() });
    });
  }
  next();
});

app.use("/api/events", eventRoutes);
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/books", bookRoutes);
app.use("/api/borrowings", borrowingRoutes);
app.use("/api/admin", adminRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
