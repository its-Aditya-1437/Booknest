# Libra Authentication & Account Module

This project now includes a complete account system using the existing `User`, `Borrowing`, `Wishlist`, and `Book` models.

## Features

- Registration with name, email, password and confirmation
- bcrypt password hashing (plain-text passwords are never stored or returned)
- Login with JWT access token
- Existing `backend/src/middleware/auth.js` reused for protected routes
- Invalid, missing and expired token handling
- My Profile view/update
- Secure password change with current-password verification
- My Books / borrowing history with due dates and overdue status
- Wishlist add/remove/list
- Frontend login/register/profile/my-books/wishlist dashboard

## API endpoints

### Public

`POST /api/auth/register`

```json
{
  "name": "Arjya",
  "email": "arjya@example.com",
  "password": "Library@123",
  "confirmPassword": "Library@123"
}
```

`POST /api/auth/login`

```json
{
  "email": "arjya@example.com",
  "password": "Library@123"
}
```

### Protected

Send the JWT as:

```text
Authorization: Bearer <token>
```

- `GET /api/auth/me`
- `GET /api/users/profile`
- `PUT /api/users/profile`
- `GET /api/users/my-books`
- `GET /api/users/wishlist`
- `POST /api/users/wishlist/:bookId`
- `DELETE /api/users/wishlist/:bookId`
- `POST /api/borrowings/:bookId`
- `PUT /api/borrowings/:id/return`
- `GET /api/borrowings/history`

## Run

1. Start MongoDB.
2. Make sure the project root `.env` contains `MONGODB_URI`, `JWT_SECRET`, and `JWT_EXPIRES_IN`.
3. Run:

```bash
npm install
npm run dev
```

4. Open `http://localhost:5000`.

The included frontend calls the API from the same Express server, so no separate frontend server is required.

## Security notes

- Passwords are hashed with bcrypt using a work factor of 12.
- Password hashes are never included in API responses.
- JWTs are signed with `JWT_SECRET` and expire according to `JWT_EXPIRES_IN`.
- Protected requests verify the token and also verify that the referenced user still exists.
- Duplicate email registration is rejected.
- Password changes require the current password.
