# Booknest — Library Management System

A responsive Library Management System built with **Node.js, Express.js, MongoDB, Mongoose, HTML, CSS and JavaScript**.

## What's new: live multi-device library + 189 real books

- **Many devices at once.** Everyone talks to one server and one database. Phones, tablets and PCs can browse, borrow and return at the same time; stock is updated atomically, so two people can never take the last copy together.
- **Live sync.** Changes (borrow, return, add/edit/delete book) are pushed to every open screen instantly via Server-Sent Events (`/api/events`). The green badge shows how many devices are online.
- **189 real books** in the raw file `data/books.json` (also `data/books.csv`): 156 authors, 17 categories, valid ISBN-13s, descriptions and Open Library cover URLs. Loaded automatically on first start (or `npm run seed`).
- **Admin overview** tab in the dashboard: library-wide stats and every loan (active / overdue / returned).
- See `MULTI_DEVICE_GUIDE.md` for how to open it from other devices.

## Main features

- User registration and login with bcrypt password hashing and JWT authentication
- Role-based access (`user` and `admin`)
- Book catalogue with title, author, category and ISBN search
- Book, author and category management for administrators
- Borrowing and returning books with stock validation and due dates
- Personal borrowing history, overdue status and wishlist
- Profile update and password change
- MongoDB connection health endpoint and clear startup errors
- Responsive Booknest landing page and personal dashboard

## Requirements

- Node.js LTS (18 or newer recommended)
- MongoDB Community Server running locally **or** a MongoDB Atlas connection string
- Windows users can use the included `.bat` setup scripts

## First-time setup (Windows)

1. Extract the ZIP.
2. Open the `Library_Management` folder in VS Code.
3. Double-click `INSTALL_AND_RUN.bat` or run:

   ```powershell
   npm.cmd install
   copy .env.example .env
   ```

4. Open `.env` and configure `MONGODB_URI` and a long random `JWT_SECRET`.
5. Optional: set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (minimum 10 characters). On startup, the app creates that admin account, or promotes the matching existing email to admin. Keep these credentials private. If the three values are blank, no admin is auto-created.
6. Make sure MongoDB is running, then double-click `START_PROJECT.bat` or run:

   ```powershell
   npm.cmd start
   ```

7. Open `http://localhost:5000`.

## MongoDB configuration

### Local MongoDB

```env
MONGODB_URI=mongodb://127.0.0.1:27017/library_management
```

The database is created automatically by MongoDB when the first document is written. No manual database creation is required.

### MongoDB Atlas

Replace the local URI with the connection string copied from Atlas, for example:

```env
MONGODB_URI=mongodb+srv://<db_username>:<db_password>@<cluster-host>/library_management?retryWrites=true&w=majority
```

Replace placeholders with your own values. In Atlas, create a database user and allow your computer's IP address in Network Access. Never share or commit your real URI/password.

## URLs

- Website: `http://localhost:5000`
- Personal dashboard: `http://localhost:5000/frontend/dashboard.html`
- API health / MongoDB status: `http://localhost:5000/api/health`

The health endpoint returns HTTP 200 only when MongoDB is connected, and HTTP 503 if the API process is up but the database is unavailable.

## Useful commands

```powershell
npm.cmd install
npm.cmd run check
npm.cmd run dev
npm.cmd start
npm.cmd run seed        # (re)load books from data/books.json, skips existing ISBNs
npm.cmd run test:data   # validate data/books.json
```

## API overview

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register a reader |
| POST | `/api/auth/login` | Login and receive JWT |
| GET | `/api/auth/me` | Current account |
| GET | `/api/books` | List/search books |
| GET/POST | `/api/books` | List books / admin add book |
| PUT/DELETE | `/api/books/:id` | Admin update/delete |
| GET/POST | `/api/books/authors` | List / admin add authors |
| GET/POST | `/api/books/categories` | List / admin add categories |
| POST | `/api/borrowings/:bookId` | Borrow a book |
| PUT | `/api/borrowings/:id/return` | Return a book |
| GET | `/api/borrowings/history` | Reader borrowing history |
| GET/PUT | `/api/users/profile` | View/update profile |
| GET | `/api/users/wishlist` | View wishlist |
| POST/DELETE | `/api/users/wishlist/:bookId` | Add/remove wishlist item |
| GET | `/api/events` | Live event stream (SSE) used by every device |
| GET | `/api/admin/stats` | Admin: library-wide numbers |
| GET | `/api/admin/borrowings?status=active\|overdue\|returned` | Admin: all loans |
| GET | `/api/admin/users` | Admin: all accounts |
| GET | `/api/health` | API and MongoDB status |

## Security notes

- `.env` is intentionally excluded from this ZIP. Create it locally from `.env.example`.
- Use a unique, strong JWT secret and admin password.
- Do not publish `.env`, Atlas credentials, or production database URLs.
- For a public production deployment, configure HTTPS, restrictive CORS, backups, rate limiting and production secrets.

## Project structure

```text
Library_Management/
├── backend/src/
│   ├── config/       # MongoDB connection
│   ├── controllers/  # Authentication, user and health logic
│   ├── middleware/   # JWT/admin protection and error handling
│   ├── models/       # User, Book, Author, Category, Borrowing, Wishlist
│   ├── routes/       # REST API routes
│   ├── app.js
│   └── server.js
├── frontend/
│   ├── index.html    # Public Booknest website
│   ├── style.css
│   ├── dashboard.html
│   ├── dashboard.css
│   └── dashboard.js
├── scripts/
├── .env.example
├── INSTALL_AND_RUN.bat
└── START_PROJECT.bat
```
