const express = require("express");
const { addClient, onlineCount } = require("../utils/realtime");

const router = express.Router();

// Live stream: GET /api/events  (EventSource on the client)
router.get("/", (req, res) => addClient(req, res));

// Quick check: GET /api/events/online
router.get("/online", (req, res) => res.json({ success: true, data: { online: onlineCount() } }));

module.exports = router;
