# Arjya Module — Book & Library Management

Base URL: `/api`

## Books
- `GET /books` — list all books
- `GET /books?search=1984` — search by title/author/category/ISBN
- `GET /books?title=...`
- `GET /books?author=...`
- `GET /books?category=...`
- `GET /books?isbn=...`
- `GET /books/:id` — complete details + availability
- `POST /books` — admin
- `PUT /books/:id` — admin
- `DELETE /books/:id` — admin

## Authors
- `GET /books/authors`
- `POST /books/authors` — admin
- `PUT /books/authors/:id` — admin
- `DELETE /books/authors/:id` — admin

## Categories
- `GET /books/categories`
- `POST /books/categories` — admin
- `PUT /books/categories/:id` — admin
- `DELETE /books/categories/:id` — admin

## Borrowing
- `POST /borrowings/:bookId` — protected user route; `dueDate` optional (14-day default)
- `PUT /borrowings/:id/return` — protected user route
- `GET /borrowings/history` — protected user route

All responses follow the project's `success/message/data` contract.

## Existing models
No schema/model structure was changed. Existing `Book`, `Author`, `Category`, and `Borrowing` models are used as provided.
