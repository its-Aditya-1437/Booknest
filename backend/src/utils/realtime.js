// Server-Sent Events hub. Every browser/phone/tablet that has Booknest open
// keeps one lightweight connection to /api/events. When any device changes data
// (borrow, return, add/edit/delete book ...) the server pushes a "change" event
// to all of them, so every screen refreshes within a moment.
const clients = new Set();
const MAX_CLIENTS = Number(process.env.MAX_LIVE_CLIENTS || 1000);

function send(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function broadcast(event, data = {}) {
  for (const res of clients) {
    try { send(res, event, data); } catch (_) { clients.delete(res); }
  }
}

function addClient(req, res) {
  if (clients.size >= MAX_CLIENTS) {
    return res.status(503).json({ success: false, message: "Too many live connections" });
  }
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no" // keep proxies (nginx/Render) from buffering the stream
  });
  res.write("retry: 3000\n\n");
  clients.add(res);
  send(res, "hello", { online: clients.size });
  broadcast("presence", { online: clients.size });

  req.on("close", () => {
    clients.delete(res);
    broadcast("presence", { online: clients.size });
  });
}

// Comment line every 25s keeps the connection open through proxies/mobile networks.
const heartbeat = setInterval(() => {
  for (const res of clients) {
    try { res.write(`: ping ${Date.now()}\n\n`); } catch (_) { clients.delete(res); }
  }
}, 25000);
heartbeat.unref();

module.exports = { addClient, broadcast, onlineCount: () => clients.size };
