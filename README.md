# Assignment 9 – Reading List

A full-stack Reading List application:

- **server/**: a REST API written with Node.js and Express 5. The books are kept in memory, so a restart brings back the seed data.
- **client/**: a React application, built with Vite, that uses the API through one API module.

## Requirements

- Node.js (current LTS; tested with v22.20.0) and npm
- Ports 3000 (API) and 5173 (Vite dev server) free

## How to install and run

The server and the client are separate npm projects. Run each one in its own terminal.

### 1. Server (http://localhost:3000)

```bash
cd server
npm install
npm start          # node server.js
# or: npm run dev  # node --watch server.js (restarts on file changes)
```

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `3000` | Port the API listens on |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only origin that CORS allows |

Example with other values (bash): `PORT=4000 CLIENT_ORIGIN=http://localhost:5174 npm start`

### 2. Client (http://localhost:5173)

```bash
cd client
npm install
cp .env.example .env   # then edit VITE_API_URL if the API is not on port 3000
npm run dev
```

| Variable (in `client/.env`) | Example | Meaning |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Base URL of the API, read with `import.meta.env.VITE_API_URL` |

Open http://localhost:5173. The client talks to the API directly through CORS. No Vite proxy is configured.

If the server runs on another port, change `VITE_API_URL` in the client and `CLIENT_ORIGIN` on the server to match. `.env` files and `node_modules` are not committed (see `.gitignore`).

## File organization

```
.
├─ server/
│   ├─ server.js          Express app: cors, express.json(), routes, /api 404, error middleware
│   ├─ booksStore.js      in-memory data; every function is async and never changes data in place
│   ├─ validate.js        hand-written validation: ids, book bodies, PATCH merge, list query options
│   ├─ package.json       "type": "module", start and dev scripts, express and cors
│   └─ package-lock.json
├─ client/
│   ├─ src/
│   │   ├─ api/books.js   every fetch call (shared request helper, query string building)
│   │   ├─ components/
│   │   │   ├─ BookForm.jsx    add a book (POST) and edit a book (PUT)
│   │   │   ├─ BookItem.jsx    one book: toggle read and rate (PATCH), delete
│   │   │   ├─ BookList.jsx    loading, error and empty states, and the list
│   │   │   ├─ Filters.jsx     search, genre, read and sort controls
│   │   │   └─ StatsPanel.jsx  statistics from GET /api/stats
│   │   ├─ constants.js   genres, sort fields, initial filters
│   │   ├─ App.jsx        page state, list request with AbortController, change handlers
│   │   ├─ main.jsx       React entry point
│   │   └─ index.css      styles
│   ├─ .env.example       documents VITE_API_URL
│   ├─ index.html
│   ├─ vite.config.js     React plugin only (no proxy)
│   └─ package.json
├─ .gitignore             node_modules/, .env, .env.local, dist/
└─ README.md
```

## API

| Method and path | Success | Errors |
|---|---|---|
| `GET /api/books` | 200, list (query options below) | 400 |
| `GET /api/books/:id` | 200, one book | 400, 404 |
| `POST /api/books` | 201, the book, with a `Location` header | 400, 409 |
| `PUT /api/books/:id` | 200, the replaced book | 400, 404, 409 |
| `PATCH /api/books/:id` | 200, the changed book | 400, 404, 409 |
| `DELETE /api/books/:id` | 204, no body | 400, 404 |
| `GET /api/stats` | 200, `{ total, read, unread, averageRating, byGenre }` | – |
| `GET /api/crash` | always 500 (see below) | – |
| any other `/api/...` | – | 404 `{ "error": "Not found" }` |

Query options for `GET /api/books` can be combined: `genre`, `read` (`true`/`false`), `q` (text in the title or author, case-insensitive), `sort` (`title`, `author`, `year`, `rating`; default by id), `order` (`asc` default, `desc`), `limit` (1–50, default 50) and `page` (default 1). An invalid value or a repeated parameter returns 400. An unknown parameter name (for example the typo `?sortt=title`) also returns 400, so mistakes are not silently ignored. When sorting by rating, books without a rating always come last.

Every error response has the shape `{ "error": "message" }`. A malformed JSON body returns 400 with `{ "error": "Malformed JSON in request body" }`. Any unexpected error is logged on the server and returns 500 with `{ "error": "Something went wrong" }`, without a stack trace.

**About `/api/crash`:** this route is kept on purpose. It throws inside an `async` handler to prove that Express 5 passes the rejected promise to the error-handling middleware: the server logs the error and answers 500 instead of crashing. It does not read or change any data.

## Testing evidence (curl)

All requests were run against a freshly started server (seed data) in this order. The output is the real `curl --include` output: status line, headers and body.

### 1. 200 – list with three combined query parameters (genre, read, sort + order)

```text
$ curl --include "http://localhost:3000/api/books?genre=fantasy&read=true&sort=year&order=desc"
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 231
ETag: W/"e7-RS6lR4Ktz7xGGQteOfWQvYujsm0"
Date: Tue, 01 Dec 2026 13:12:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

[{"id":6,"title":"The Name of the Wind","author":"Patrick Rothfuss","year":2007,"genre":"fantasy","read":true,"rating":5},{"id":1,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}]
```

### 2. 200 – one book

```text
$ curl --include http://localhost:3000/api/books/1
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 108
ETag: W/"6c-wksYbf6e3ZJvQpjSjKuybvZ7BPQ"
Date: Tue, 01 Dec 2026 13:12:25 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":1,"title":"The Hobbit","author":"J.R.R. Tolkien","year":1937,"genre":"fantasy","read":true,"rating":5}
```

### 3. 201 – create a book (note the Location header; the server chose the id)

```text
$ curl --include -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d '{"title":"Dune Messiah","author":"Frank Herbert","year":1969,"genre":"fiction"}'
HTTP/1.1 201 Created
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Location: /api/books/8
Content-Type: application/json; charset=utf-8
Content-Length: 113
ETag: W/"71-H/VcqULdLMekRmPrAN6nuFxFedg"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":8,"title":"Dune Messiah","author":"Frank Herbert","year":1969,"genre":"fiction","read":false,"rating":null}
```

### 4. 400 – invalid body (empty title and a year in the future; the first problem found is reported)

```text
$ curl --include -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d '{"title":"","author":"Nobody","year":3000,"genre":"fiction"}'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 69
ETag: W/"45-KW1M+ynpOceHEzSl3EGUITl4wAI"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"\"title\" must be 1 to 100 characters long after trimming"}
```

### 5. 400 – repeated query parameter

```text
$ curl --include "http://localhost:3000/api/books?genre=fiction&genre=history"
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 61
ETag: W/"3d-mM/lbCwRVSd1m+BO8iyf9IKY7kg"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Query parameter \"genre\" must be given only once"}
```

### 6. 404 – missing book

```text
$ curl --include http://localhost:3000/api/books/99
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 37
ETag: W/"25-RTk1gNJbCDq7JJxSLpp0pWjsLA0"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book with id 99 not found"}
```

### 7. 409 – duplicate (same title and author, compared case-insensitively)

```text
$ curl --include -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d '{"title":"the hobbit","author":"j.r.r. tolkien","year":1937,"genre":"fantasy"}'
HTTP/1.1 409 Conflict
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 73
ETag: W/"49-z9X2kY0The33y3q1gzcfSxnTNIM"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"A book titled \"the hobbit\" by j.r.r. tolkien already exists"}
```

### 8. GET /api/stats before the changes below

```text
$ curl --include http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 127
ETag: W/"7f-h0n71tmeUSwH2ubWjsQu9x+RWnk"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":8,"read":4,"unread":4,"averageRating":4.5,"byGenre":{"fantasy":2,"fiction":3,"science":1,"history":1,"non-fiction":1}}
```

### 9. PATCH book 2 – only the rating is sent; every other field is kept

```text
$ curl --include -X PATCH http://localhost:3000/api/books/2 -H "Content-Type: application/json" -d '{"rating":5}'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 101
ETag: W/"65-tfYAodpECMbYmfiA4UZr6aHYVfE"
Date: Tue, 01 Dec 2026 13:12:26 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":2,"title":"1984","author":"George Orwell","year":1949,"genre":"fiction","read":true,"rating":5}
```

### 10. PUT book 2 – the full book is replaced; read and rating were not sent, so they return to their defaults (false, null)

```text
$ curl --include -X PUT http://localhost:3000/api/books/2 -H "Content-Type: application/json" -d '{"title":"1984","author":"George Orwell","year":1949,"genre":"fiction"}'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 105
ETag: W/"69-9RZxWgjiUwBk5JAy/uFO1hvK3oQ"
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"id":2,"title":"1984","author":"George Orwell","year":1949,"genre":"fiction","read":false,"rating":null}
```

### 11. 204 – delete

```text
$ curl --include -X DELETE http://localhost:3000/api/books/3
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

### 12. 404 – the same delete repeated

```text
$ curl --include -X DELETE http://localhost:3000/api/books/3
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 36
ETag: W/"24-b1CIVus4mTfq8V58s1hQKa1y69M"
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Book with id 3 not found"}
```

### 13. GET /api/stats after the changes (book 3, the only science book, is gone and book 2 lost its rating)

```text
$ curl --include http://localhost:3000/api/stats
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 115
ETag: W/"73-gtZkuEP6EnL0QrA3qPxqMR+Y16c"
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"total":7,"read":3,"unread":4,"averageRating":4.7,"byGenre":{"fantasy":2,"fiction":3,"history":1,"non-fiction":1}}
```

### 14. 400 – malformed JSON body (JSON error instead of the Express HTML page)

```text
$ curl --include -X POST http://localhost:3000/api/books -H "Content-Type: application/json" -d '{"title": "Broken",'
HTTP/1.1 400 Bad Request
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 42
ETag: W/"2a-Kp6r6EoQdfa9J08PVdn0M1MJ9NY"
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Malformed JSON in request body"}
```

### 15. 404 – unknown /api path

```text
$ curl --include http://localhost:3000/api/nothing
HTTP/1.1 404 Not Found
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 21
ETag: W/"15-bm7tJgu8FHlq5QU+Y6gDxOGPfRc"
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Not found"}
```

### 16. 500 – error middleware (deliberate crash route)

```text
$ curl --include http://localhost:3000/api/crash
HTTP/1.1 500 Internal Server Error
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Content-Type: application/json; charset=utf-8
Content-Length: 32
ETag: W/"20-cI8B1wZuBEyTE5ClDvphKZx7wd0"
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5

{"error":"Something went wrong"}
```

### 17. OPTIONS – preflight sent by hand (the browser version is in the next section)

```text
$ curl --include -X OPTIONS http://localhost:3000/api/books/2 -H "Origin: http://localhost:5173" -H "Access-Control-Request-Method: PATCH" -H "Access-Control-Request-Headers: content-type"
HTTP/1.1 204 No Content
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin, Access-Control-Request-Headers
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: content-type
Content-Length: 0
Date: Tue, 01 Dec 2026 13:12:27 GMT
Connection: keep-alive
Keep-Alive: timeout=5
```

## CORS preflight in the browser (Network tab)

The client was opened at `http://localhost:5173` in Chrome. From the page, the same request that the rating control sends was triggered: `updateBook(1, { rating: 4 })` from `src/api/books.js`, which sends a `PATCH`. The network events were recorded with Chrome DevTools, which is the data shown in the Network tab. The requests to the API were:

| # | Type | Method and URL | Status |
|---|---|---|---|
| 1 | fetch | `GET http://localhost:3000/api/books?order=asc` | 200 |
| 2 | fetch | `GET http://localhost:3000/api/stats` | 200 |
| 3 | **preflight** | `OPTIONS http://localhost:3000/api/books/1` | **204** |
| 4 | fetch | `PATCH http://localhost:3000/api/books/1` | 200 |

Response headers of the preflight (request 3):

```text
Access-Control-Allow-Origin: http://localhost:5173
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: content-type
Vary: Origin, Access-Control-Request-Headers
Content-Length: 0
X-Powered-By: Express
Connection: keep-alive
Keep-Alive: timeout=5
```

What this shows:

- The two `GET` requests had **no** preflight. They are "simple" requests: no custom headers and no body.
- The `PATCH` needed a preflight for two reasons: `PATCH` is not a simple method, and the request has a `Content-Type: application/json` header. The browser first sent `OPTIONS` with `Origin: http://localhost:5173`, `Access-Control-Request-Method: PATCH` and `Access-Control-Request-Headers: content-type`.
- The `cors` package answered 204 and allowed exactly that origin, method and header, so the browser then sent the real `PATCH`. The `PATCH` response also carries `Access-Control-Allow-Origin: http://localhost:5173`.
- `Access-Control-Allow-Origin` is the single client origin, never `*`.
- During the first page load the Network tab also showed two `GET` requests marked **canceled**. React's StrictMode runs each effect twice in development. The cleanup of the first run calls `controller.abort()`, so the first request is cancelled. This is the `AbortController` cleanup working.
