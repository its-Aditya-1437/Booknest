# Integration Contract

API base:
http://localhost:5000/api

Success response:

{
  "success": true,
  "message": "Message",
  "data": {}
}

Error response:

{
  "success": false,
  "message": "What went wrong"
}

## Shared models

User
Book
Author
Category
Borrowing
Wishlist

## Ownership

Sayan:
Architecture, shared setup, integration, final testing.

Smriti:
Auth + users + wishlist + user-side history.

Arjya:
Books + authors + categories + borrow/return.

Aditya:
Frontend/UI + API consumption.

## Rules

1. No second Express server.
2. No second MongoDB connection.
3. No duplicate Mongoose models.
4. Frontend must never connect directly to MongoDB.
5. Shared field names must stay consistent.
6. Protected routes use `protect` from `backend/src/middleware/auth.js`.
