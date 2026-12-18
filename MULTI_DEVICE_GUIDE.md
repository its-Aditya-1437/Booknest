# Using Booknest on many devices at the same time

Booknest is a client/server app: **one** server + **one** MongoDB, many browsers. Anything done on one device appears on all the others within a moment (no refresh needed).

## A. Same Wi-Fi / LAN (library desk PCs, phones, tablets)

1. Start the server on one computer: `npm start` (or `START_PROJECT.bat`).
2. The console prints lines such as `Open on other devices (same Wi-Fi): http://192.168.1.20:5000`.
3. Open that address on every other device. They must be on the same network.
4. If it does not load, allow Node.js / port 5000 in the Windows Firewall (Private networks).

`HOST=0.0.0.0` in `.env` (the default) is what makes the server reachable from other devices. Use `127.0.0.1` to restrict it to this PC.

## B. Anywhere on the internet

Deploy as described in `DEPLOYMENT_GUIDE.md` (Render + MongoDB Atlas, or `docker compose up --build`). Everyone opens the same public URL. Use HTTPS in production.

## What stays in sync

| Action on one device | Effect on all other devices |
|---|---|
| Borrow / return a book | "x of y available" updates instantly; dashboards refresh |
| Admin adds / edits / deletes a book | Catalogue updates instantly |
| Device opens / closes the site | "Live · N devices online" badge updates |

## Notes

- Live updates use Server-Sent Events. If a proxy blocks them, the badge shows "Reconnecting…" and the page still works; reload to refresh.
- Run **one** server process (multiple copies would each only notify their own clients).
- The first start inserts the 189 books from `data/books.json` when the catalogue has fewer than 50 books. Set `AUTO_SEED=false` to disable. `npm run seed` adds any missing titles (matched by ISBN) and never overwrites edits.
- Cover pictures load from Open Library by ISBN; if one is missing, a generated cover is shown instead.
