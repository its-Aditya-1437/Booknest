# Booknest — Deployment Guide

The app is one Node.js server that serves both the website and the API, so you deploy **one service + one MongoDB database**.

---
## Option A — Run on your own PC (5 minutes)

1. Install **Node.js 18+** (https://nodejs.org) and **MongoDB Community** (https://www.mongodb.com/try/download/community) — or use Atlas (Option B step 1).
2. Unzip, open a terminal in the `Library_Management` folder.
3. Install and create config:
   ```
   npm install
   node scripts/init-env.js
   ```
4. Open `.env` and set an admin login (so you can manage books):
   ```
   ADMIN_EMAIL=admin@booknest.com
   ADMIN_PASSWORD=Admin@12345
   ```
5. (Optional) add sample books: `npm run seed`
6. Start: `npm start` → open http://localhost:5000
   Health check: http://localhost:5000/api/health

Windows shortcut: double-click `INSTALL_AND_RUN.bat`, then `START_PROJECT.bat`.

---
## Option B — Deploy online free (Render + MongoDB Atlas)

### 1. Create the database (MongoDB Atlas)
1. Sign up at https://www.mongodb.com/atlas → create a **free M0 cluster**.
2. *Database Access* → Add user (username + password, save them).
3. *Network Access* → Add IP → **Allow access from anywhere (0.0.0.0/0)**.
4. *Connect → Drivers* → copy the URI and put your password in, adding the database name:
   `mongodb+srv://USER:PASSWORD@cluster0.xxxx.mongodb.net/library_management?retryWrites=true&w=majority`

### 2. Put the code on GitHub
```
cd Library_Management
git init && git add . && git commit -m "Booknest"
```
Create an empty repo on github.com, then `git remote add origin <repo-url>` and `git push -u origin main`.
(`.env` is git-ignored, so secrets are not uploaded.)

### 3. Deploy on Render
1. https://render.com → **New → Blueprint** → pick your repo (it reads `render.yaml`).
   *(Or New → Web Service: Build `npm ci`, Start `npm start`.)*
2. Fill in the environment variables:
   - `MONGODB_URI` = your Atlas URI
   - `ADMIN_EMAIL` / `ADMIN_PASSWORD` = your admin login (password ≥ 10 characters)
   - `JWT_SECRET` is generated automatically
3. Click **Deploy**. In ~3 minutes you get `https://booknest-library.onrender.com`.
4. Verify `https://<your-url>/api/health` returns `{"success":true...}`.

*Free Render services sleep after inactivity; the first load may take ~30 seconds.*

### 4. (Optional) Add sample books
On your PC, put the Atlas URI in `.env` as `MONGODB_URI`, then run `npm run seed`.

---
## Option C — Docker (any VPS / your PC)

```
docker compose up --build -d
```
Open http://localhost:5000. Admin defaults to `admin@booknest.com` / `Admin@12345` —
**change them** by exporting `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` before running.
Seed sample books: `docker compose exec app node scripts/seed.js`

---
## Using the app
- Register a reader account on the home page, or log in with the admin account.
- Admin can add/edit/delete books, authors, categories.
- Readers can search, borrow, return, and use the wishlist from the dashboard.

## Troubleshooting
| Problem | Fix |
|---|---|
| `MongoDB connection failed` | Check `MONGODB_URI`; Atlas needs IP 0.0.0.0/0 and the correct password (URL-encode special characters like `@` as `%40`). |
| `Set both ADMIN_EMAIL and ADMIN_PASSWORD` | Fill both (password ≥ 10 chars) or leave both empty. |
| Port in use | Change `PORT` in `.env`. |
| Blank page after deploy | Open `/api/health`; if it is 503 the database is not connected. |
