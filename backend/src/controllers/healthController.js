const mongoose = require("mongoose");

function health(req, res) {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    status: connected ? "ok" : "database_unavailable",
    message: connected ? "Library Management API and database are ready" : "API is running but MongoDB is not connected",
    database: {
      connected,
      state: ["disconnected", "connected", "connecting", "disconnecting"][mongoose.connection.readyState] || "unknown",
      name: connected ? mongoose.connection.name : null,
      host: connected ? mongoose.connection.host : null
    },
    timestamp: new Date().toISOString()
  });
}

module.exports = { health };
