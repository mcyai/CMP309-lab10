# Assignment 11 – Reading List with accounts, JWT and roles

A full-stack Reading List application where every person has an account:

- **server/**: a REST API written with Node.js, Express 5 and Mongoose. People register and log in; passwords are stored as bcrypt hashes and a login returns a signed JWT that the client sends in the `Authorization: Bearer` header. Every user sees and changes **only their own books**. Authors are shared: any logged-in user can list and add them, only an administrator can edit or delete them.
- **client/**: a React application, built with Vite, with a login and registration page, a session kept in `localStorage`, a protected route, automatic handling of a `401`, and buttons that depend on the role.
- **compose.yaml**: runs MongoDB locally with Docker Compose.

This project continues the Assignment 10 repository (the last commit of that assignment is tagged `assignment10-final`); everything Assignment 10 built (filters, paging, statistics, validation, error handling) still works, now behind the login.

## Requirements

- Node.js (current LTS; tested with v22.20.0) and npm
- Docker with Docker Compose (MongoDB 8 runs in a container)
- Ports 3000 (API), 5173 (Vite dev server) and 27017 (MongoDB, only on 127.0.0.1) free

## How to install and run

Three parts, in this order. Use one terminal for each of the last two.

### 1. Database (127.0.0.1:27017)

```bash
docker compose up -d      # from the repository root
```

The service is named `mongo`, the container `readinglist-mongo`, and the data lives in the named volume `readinglist_mongo-data`.
Stop it with `docker compose down` (data is kept) or `docker compose down -v` (data is deleted).

### 2. Server (http://localhost:3000)

```bash
cd server
npm install
cp .env.example .env     # then edit the values (see the table below)
npm run seed             # empties users, authors and books, then inserts sample data
npm run seed-admin       # creates (or replaces) the administrator named in .env
npm start                # node --env-file=.env server.js
# or: npm run dev        # node --env-file=.env --watch server.js
```

`npm run seed` empties the `users` collection too, so run `npm run seed-admin` **after** it, every time.

| Variable (in `server/.env`) | Example | Meaning |
|---|---|---|
| `PORT` | `3000` | Port the API listens on |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only origin CORS allows (never `*`) |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/readinglist` | MongoDB connection string |
| `JWT_SECRET` | 48 random bytes, base64url | Key that signs and checks every token. At least 32 characters: the server prints a message and exits with code 1 if it is missing or shorter. Never commit it. |
| `JWT_EXPIRES_IN` | `1h` | Lifetime of a token (a number means seconds; a string such as `1h` or `7d` is also accepted) |
| `SEED_PASSWORD` | your own value | Password given to the sample accounts `npm run seed` creates (8 to 72 bytes) |
| `ADMIN_EMAIL` | `admin@example.com` | E-mail of the administrator `npm run seed-admin` creates |
| `ADMIN_PASSWORD` | your own value | Password of that administrator (8 to 72 bytes) |
| `MONGOOSE_DEBUG` | unset | Set to `true` to print every query Mongoose sends |

Generate a secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

`.env.example` contains only placeholders; the real `.env` is listed in `.gitignore` and was never committed.

**Accounts created by `npm run seed`** (all with the password from `SEED_PASSWORD`): `ada@example.com` and `grace@example.com` (role `user`; both own a book called "1984", which is allowed because a title is unique per owner) and `admin@example.com` (role `admin`). `npm run seed-admin` adds the administrator from `ADMIN_EMAIL`, whose role can never be set through the API.

The server connects to MongoDB **before** it listens. If the connection fails it prints a clear message and exits with code 1 (`serverSelectionTimeoutMS` is 3 seconds). Before the first request it also runs `Book.syncIndexes()`, `Author.init()` and `User.init()`, so the unique indexes exist (and the old title-and-author index of Assignment 10 is replaced by the per-owner one).

If Docker is not available, a free MongoDB Atlas cluster can be used instead: only `MONGODB_URI` in your own `.env` changes (never commit it, it contains a password). This project was tested with the Docker setup.

### 3. Client (http://localhost:5173)

```bash
cd client
npm install
cp .env.example .env   # then edit VITE_API_URL if the API is not on port 3000
npm run dev
```

| Variable (in `client/.env`) | Example | Meaning |
|---|---|---|
| `VITE_API_URL` | `http://localhost:3000` | Base URL of the API |

Open http://localhost:5173: you land on the login page. Log in as `ada@example.com` (or register a new account), and you see only that account's books.

No Vite proxy is used: the browser calls the API directly and the server allows the client origin with CORS. `.env` files and `node_modules` are not committed (see `.gitignore`).

## File organization

```
.
├─ compose.yaml            MongoDB 8, port on 127.0.0.1 only, named volume
├─ server/
│   ├─ middleware/
│   │   ├─ requestLogger.js  logs method, URL, status and time of every request (never bodies or tokens)
│   │   ├─ validateId.js     rejects a malformed :id with 400 before any query
│   │   └─ auth.js           requireAuth (who are you?) and requireRole (are you allowed?)
│   ├─ models/
│   │   ├─ User.js         e-mail (unique), passwordHash (never selected or sent), role
│   │   ├─ Book.js         owner + title + author unique per owner, rating rule, tags
│   │   ├─ Author.js       schema, unique index (name)
│   │   └─ toJSON.js       the one toJSON transform shared by all schemas (removes passwordHash)
│   ├─ config.js           reads and checks JWT_SECRET and JWT_EXPIRES_IN when the server starts
│   ├─ passwords.js        bcrypt (cost 12): hash, verify, 8-to-72-byte rule, dummy hash
│   ├─ tokens.js           signToken / verifyToken (HS256 only)
│   ├─ server.js           connect, middleware chain, auth routes, authors, books, stats, error middleware
│   ├─ seed.js             npm run seed (sample users, authors and books)
│   ├─ seed-admin.js       npm run seed-admin (the administrator from .env)
│   ├─ .env.example        placeholders for every variable
│   ├─ package.json        "type": "module"; start, dev, seed and seed-admin scripts
│   └─ package-lock.json
├─ client/
│   ├─ src/
│   │   ├─ api/
│   │   │   ├─ session.js  the only code that touches localStorage (token + user)
│   │   │   ├─ request.js  the only fetch call; adds the token; reports a 401 once
│   │   │   ├─ auth.js     register, login and /api/me calls
│   │   │   ├─ books.js    books and statistics calls
│   │   │   └─ authors.js  author calls (list, create, update, delete)
│   │   ├─ pages/          LoginPage (login and registration), BooksPage (the old App)
│   │   ├─ components/     BookForm, BookItem, BookList, Filters, StatsPanel, AuthorsPanel, Pagination, ErrorMessage
│   │   ├─ AuthContext.jsx the session state: user, token, login, register, logout, expiry notice
│   │   ├─ ProtectedRoute.jsx  sends visitors without a session to /login
│   │   ├─ App.jsx         the routes
│   │   ├─ constants.js
│   │   └─ main.jsx        BrowserRouter > AuthProvider > App
│   ├─ .env.example        VITE_API_URL
│   └─ package.json
├─ .gitignore
└─ README.md
```

## Middleware order (server.js)

Express runs middleware in the order it is registered, so the order is part of the design. Every request passes through this chain, top to bottom:

| # | Middleware | Why it is exactly here |
|---|---|---|
| 1 | `requestLogger` | First, so even a request that is rejected later (a 401, a 404, a crash) is logged. It reads the status in the `finish` event, so it sees the final answer. It never logs bodies or the `Authorization` header. |
| 2 | `cors(...)` | Before authentication: a browser sends the preflight `OPTIONS` request **without** the `Authorization` header, so if `requireAuth` ran first it would answer the preflight with 401 and the browser would never send the real request. (Experiment in the reasoning answers.) |
| 3 | `express.json()` | Before the routes that read `req.body`. A malformed body becomes a clean 400 JSON error through the error middleware. |
| 4 | public routes `POST /api/auth/register` and `/api/auth/login` | Registered **before** the `requireAuth` lines on purpose: nobody has a token yet when they log in. |
| 5 | `requireAuth` on `/api/me`, `/api/authors`, `/api/books`, `/api/stats` | Applied to the path prefixes, so a route added later under one of them is protected without anybody having to remember it. It verifies the token, loads the user from the database and sets `req.user`. |
| 6 | per-route `requireRole('admin')`, then `validateId` | After authentication (it needs `req.user`) and **before** `validateId`, so a user without permission gets 403 and learns nothing else about the request (not even whether the id was well formed). |
| 7 | the route handlers | Every book query includes `owner: req.user.id`. |
| 8 | the `/api` 404 handler | After all routes: an unknown `/api` path is a JSON 404, not Express's HTML page. |
| 9 | the four-parameter error middleware | Last, so it catches errors from everything above. It answers 500 with a generic message and logs the details on the server. |

## API

All error responses are `{ "error": "message" }`; a validation failure adds `"details": [...]`, one message per failing field. Every route except the two public ones needs `Authorization: Bearer <token>`; without a valid token the answer is `401` with `WWW-Authenticate: Bearer`.

| Method and path | Who | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | public | 201 (the user, never the hash) | 400, 409 (e-mail taken) |
| `POST /api/auth/login` | public | 200 `{ token, user }` | 400, 401 (same message for a wrong password and an unknown e-mail) |
| `GET /api/me` | any logged-in user | 200 | 401 |
| `GET /api/authors`, `GET /api/authors/:id` | any logged-in user | 200 | 400, 401, 404 |
| `POST /api/authors` | any logged-in user | 201 + `Location` | 400, 401, 409 |
| `PATCH /api/authors/:id` | **admin** | 200 | 400, 401, 403, 404, 409 |
| `DELETE /api/authors/:id` | **admin** | 204 | 400, 401, 403, 404, 409 (author still has books) |
| `GET /api/books` (query options below) | owner only | 200 + `X-Total-Count` | 400, 401 |
| `GET /api/books/:id` | owner only | 200 (author populated) | 400, 401, 404 |
| `POST /api/books` | any logged-in user | 201 + `Location` | 400, 401, 409 |
| `PUT /api/books/:id`, `PATCH /api/books/:id` | owner only | 200 | 400, 401, 404, 409 |
| `DELETE /api/books/:id` | owner only | 204 | 400, 401, 404 |
| `GET /api/stats` | owner only (own books) | 200 | 401 |
| `GET /api/crash` | public | 500 (deliberate, for the error-middleware demo of Assignment 10) | – |

A book that belongs to somebody else is answered with **404, not 403**: a 403 would confirm that the id exists.

Query options of `GET /api/books` (they can be combined): `genre`, `read`, `author`, `tag`, `q` (case-insensitive text in the title, escaped before it becomes a regular expression), `sort` (`title`, `year`, `rating`, `createdAt`), `order` (`asc`, `desc`), `limit` (1–50, default 10) and `page` (default 1). An invalid, unknown or repeated parameter is a 400. The total number of matching books, counted before paging, is sent in `X-Total-Count` (exposed to the browser through `Access-Control-Expose-Headers`). The page and the count are requested at the same time with `Promise.all`.

**Books without a rating when sorting by rating:** the `rating` field stores `null`, and MongoDB sorts `null` before every number. So they come **first** with `order=asc` and **last** with `order=desc`. I kept this natural MongoDB behaviour instead of adding extra code; the evidence below (and my own check: `sort=rating&order=desc` lists the rated books first) confirms it. Ties are broken by `_id` so paging is stable.

How the rules are enforced:

- **Passwords**: bcrypt with cost 12 (`passwords.js`). bcrypt only reads the first **72 bytes**, so a longer password is rejected at registration (checked in bytes with `Buffer.byteLength`, not characters) instead of being silently cut. The minimum is 8 characters. The hash is stored in `passwordHash`, which is `select: false` and removed by `toJSON`, so it can neither be queried by accident nor sent.
- **Tokens**: HS256 JWTs with the payload `{ role, sub, iat, exp }` (`sub` is the user id). `verifyToken` pins `algorithms: ['HS256']`, so a token with another algorithm (or `none`) is refused. The role in the token is only informational: `requireAuth` loads the user from the database, so the **database** decides the role and a deleted user's token stops working.
- **Ownership**: the owner of a book is set on the server from `req.user`. A body field named `owner` is ignored (`pick()` never copies it). Every query, including the statistics aggregation (`$match` on `owner`), is filtered by the owner.
- **Roles**: `role` is never read from a request. Registration always creates a `user`; the only way to get an administrator is `npm run seed-admin`.
- **Schemas** hold every field rule (types, `required`, `min`/`max` through custom validators, `minLength`, `maxLength`, `enum`, defaults, the rating rule, at most 5 tags of 1–20 characters). The routes do not repeat them.
- **PATCH and PUT** use find → change → `save()` so Mongoose validates the whole book. A `pre('validate')` hook marks `rating` as modified when `read` changed, because Mongoose only validates changed paths: this makes `PATCH {"read": false}` fail while the book still has a rating.
- **Errors**: `route()` wraps every handler and calls one helper, `translateDbError`: `ValidationError` → 400, `CastError` → 400, duplicate key `11000` → 409 (the message depends on which index failed: e-mail, author name or book). Anything else goes to the four-parameter error middleware (500 with `{ "error": "Something went wrong" }`, logged on the server).
- **Duplicates** are never searched for: the unique indexes make the database answer with code 11000. Books are unique per `owner + title + author` (collation `en`, strength 2, so the title is compared case-insensitively); two users may therefore own the same book. E-mails are stored trimmed and lower-case under a unique index.
- **Integrity**: deleting an author who still has books (of any user) is a 409, checked in the route with `Book.countDocuments`.
- **CORS** uses the single `CLIENT_ORIGIN`, and `express.json()` is registered before the routes.

## Testing evidence (curl)

Every request below was run against the real server and database after `npm run seed`. To keep this README readable, the headers `X-Powered-By`, `Access-Control-*`, `Vary`, `ETag`, `Date`, `Connection` and `Keep-Alive` are left out of the output (they are identical in every response, except the first example which shows the CORS headers); status line, the other headers and the body are shown as received. Ids differ on every seed.

### 1. 200 – list with a combination of query parameters (`genre`, `sort`, `order`, `limit`); note `X-Total-Count` (3 fiction books exist, 2 are on the page). This one shows all headers.

```text
$ curl -si 'http://localhost:3000/api/books?genre=fiction&sort=year&order=desc&limit=2'
HTTP/1.1 200 OK
X-Powered-By: Express
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin
Access-Control-Expose-Headers: X-Total-Count,Location
X-Total-Count: 3
Content-Type: application/json; charset=utf-8
Content-Length: 554

[{"title":"Dune","author":{"name":"Frank Herbert","id":"6b1683f8cb3de6667abb130b"},"year":1965,"genre":"fiction","read":false,"rating":null,"tags":["space","classic"],"createdAt":"2026-12-07T10:01:28.352Z","updatedAt":"2026-12-07T10:01:28.352Z","id":"6b1683f8cb3de6667abb1313"},{"title":"1984","author":{"name":"George Orwell","id":"6b1683f8cb3de6667abb1308"},"year":1949,"genre":"fiction","read":true,"rating":4,"tags":["dystopia","classic"],"createdAt":"2026-12-07T10:01:28.352Z","updatedAt":"2026-12-07T10:01:28.352Z","id":"6b1683f8cb3de6667abb130f"}]
```

### 2. 200 – one book, with the populated author `{ id, name }`

```text
$ curl -si http://localhost:3000/api/books/6b1683f8cb3de6667abb130d
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 283

{"title":"The Hobbit","author":{"name":"J.R.R. Tolkien","id":"6b1683f8cb3de6667abb1307"},"year":1937,"genre":"fantasy","read":true,"rating":5,"tags":["classic","adventure"],"createdAt":"2026-12-07T10:01:28.352Z","updatedAt":"2026-12-07T10:01:28.352Z","id":"6b1683f8cb3de6667abb130d"}
```

### 3. 200 – GET /api/stats before the changes below

```text
$ curl -si http://localhost:3000/api/stats
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 127

{"total":8,"read":4,"unread":4,"averageRating":4.3,"byGenre":{"fantasy":2,"fiction":3,"history":1,"non-fiction":1,"science":1}}
```

### 4. 201 – create a book (note the `Location` header; the tag `Memoir` was lower-cased to `memoir`)

```text
$ curl -si -X POST http://localhost:3000/api/books -H 'Content-Type: application/json' -d '{"title":"Homage to Catalonia","author":"6b1683f8cb3de6667abb1308","year":1938,"genre":"history","read":true,"rating":5,"tags":["Memoir","war"]}'
HTTP/1.1 201 Created
Location: /api/books/6b1683f8904201e9e1cb5151
Content-Type: application/json; charset=utf-8
Content-Length: 284

{"title":"Homage to Catalonia","author":{"name":"George Orwell","id":"6b1683f8cb3de6667abb1308"},"year":1938,"genre":"history","read":true,"rating":5,"tags":["memoir","war"],"createdAt":"2026-12-07T10:01:28.851Z","updatedAt":"2026-12-07T10:01:28.851Z","id":"6b1683f8904201e9e1cb5151"}
```

### 5. 400 – invalid body (details: one message per failing field)

```text
$ curl -si -X POST http://localhost:3000/api/books -H 'Content-Type: application/json' -d '{"title":"","author":"6b1683f8cb3de6667abb1308","year":3000,"genre":"poetry"}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 200

{"error":"Validation failed","details":["\"title\" is required","\"year\" must be an integer between 1000 and 2026","\"genre\" must be one of: fiction, non-fiction, science, history, fantasy, other"]}
```

### 6. 400 – a rating sent for a book that is not read

```text
$ curl -si -X POST http://localhost:3000/api/books -H 'Content-Type: application/json' -d '{"title":"Unread but rated","author":"6b1683f8cb3de6667abb1308","year":1990,"read":false,"rating":4}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 92

{"error":"Validation failed","details":["\"rating\" is only allowed when \"read\" is true"]}
```

### 7. 400 – malformed id

```text
$ curl -si http://localhost:3000/api/books/not-an-id
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 86

{"error":"Invalid id \"not-an-id\": the id must be a 24-character hexadecimal string"}
```

### 8. 404 – well-formed id that does not exist

```text
$ curl -si http://localhost:3000/api/books/6b1682e2d262d7945697d000
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8
Content-Length: 59

{"error":"Book with id 6b1682e2d262d7945697d000 not found"}
```

### 9. 400 – author id that does not exist

```text
$ curl -si -X POST http://localhost:3000/api/books -H 'Content-Type: application/json' -d '{"title":"Ghost Writer","author":"6b1682e2d262d7945697d000","year":2000}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 66

{"error":"Author with id 6b1682e2d262d7945697d000 does not exist"}
```

### 10. 409 – duplicate book (the title differs only in case; the answer comes from the unique index, code 11000)

```text
$ curl -si -X POST http://localhost:3000/api/books -H 'Content-Type: application/json' -d '{"title":"the hobbit","author":"6b1683f8cb3de6667abb1307","year":1937}'
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8
Content-Length: 60

{"error":"A book with this title and author already exists"}
```

### 11. 409 – deleting an author who still has books

```text
$ curl -si -X DELETE http://localhost:3000/api/authors/6b1683f8cb3de6667abb1307
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8
Content-Length: 86

{"error":"Author \"J.R.R. Tolkien\" still has 2 book(s); delete or change them first"}
```

### 12. 200 – GET /api/stats after two books were created (the second one, “Temp Book”, is deleted next)

```text
$ curl -si http://localhost:3000/api/stats
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8
Content-Length: 138

{"total":10,"read":5,"unread":5,"averageRating":4.4,"byGenre":{"fantasy":2,"fiction":3,"history":2,"non-fiction":1,"other":1,"science":1}}
```

### 13. 204 – delete a book

```text
$ curl -si -X DELETE http://localhost:3000/api/books/6b1683f9904201e9e1cb5155
HTTP/1.1 204 No Content
```

### 14. 404 – the same delete repeated

```text
$ curl -si -X DELETE http://localhost:3000/api/books/6b1683f9904201e9e1cb5155
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8
Content-Length: 59

{"error":"Book with id 6b1683f9904201e9e1cb5155 not found"}
```

### 15. 400 – malformed JSON body (a JSON error, not Express's HTML page)

```text
$ curl -si -X POST http://localhost:3000/api/books -H 'Content-Type: application/json' -d '{bad json'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 42

{"error":"Malformed JSON in request body"}
```

### 16. 404 – unknown /api path

```text
$ curl -si http://localhost:3000/api/nothing
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8
Content-Length: 21

{"error":"Not found"}
```

### 17. 400 – repeated query parameter

```text
$ curl -si 'http://localhost:3000/api/books?genre=fiction&genre=history'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 61

{"error":"Query parameter \"genre\" must be given only once"}
```

### 18. 400 – PATCH `{ "read": false }` on a rated book (the rating rule is checked as a whole)

```text
$ curl -si -X PATCH http://localhost:3000/api/books/6b1683f8cb3de6667abb130d -H 'Content-Type: application/json' -d '{"read":false}'
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8
Content-Length: 92

{"error":"Validation failed","details":["\"rating\" is only allowed when \"read\" is true"]}
```

### 19. 500 – error middleware (deliberate crash route; no internal details are exposed)

```text
$ curl -si http://localhost:3000/api/crash
HTTP/1.1 500 Internal Server Error
Content-Type: application/json; charset=utf-8
Content-Length: 32

{"error":"Something went wrong"}
```


### mongosh

Run inside the container: `docker compose exec mongo mongosh readinglist --eval "<command>"`.

```text
> db.books.findOne()
{
  _id: ObjectId('6b1683adb4cef25f8f65ffde'),
  title: 'The Hobbit',
  author: ObjectId('6b1683adb4cef25f8f65ffd8'),
  year: 1937,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'classic', 'adventure' ],
  __v: 0,
  createdAt: ISODate('2026-12-07T10:00:13.350Z'),
  updatedAt: ISODate('2026-12-07T10:00:13.350Z')
}
```

The author is **referenced**: the book stores only the author's `_id` (an ObjectId), not a copy of the name. The tags are **embedded** as an array inside the book. `__v` is Mongoose's version key and `_id` is the real id; the API's `toJSON` transform turns `_id` into the string `id` and hides `__v`.

```text
> db.authors.findOne()
{
  _id: ObjectId('6b1683adb4cef25f8f65ffd8'),
  name: 'J.R.R. Tolkien',
  born: 1892,
  __v: 0,
  createdAt: ISODate('2026-12-07T10:00:13.344Z'),
  updatedAt: ISODate('2026-12-07T10:00:13.344Z')
}
```

The `_id` here is the same value that the book above stores in its `author` field. That is the whole relationship.

```text
> db.books.getIndexes()
[
  { v: 2, key: { _id: 1 }, name: '_id_' },
  {
    v: 2,
    key: { title: 1, author: 1 },
    name: 'title_1_author_1',
    unique: true,
    collation: { locale: 'en', caseLevel: false, caseFirst: 'off', strength: 2, ... }
  }
]
```

My unique index is `title_1_author_1`: `unique: true` on the pair (title, author). Its `collation` with `strength: 2` ignores case, so `"the hobbit"` and `"The Hobbit"` count as the same title for the same author (see the 409 above).

## Reasoning questions

1. **Persistence.** After restarting the server the data was still there (8 books before and after). `docker compose down` followed by `up -d` also kept all 8 books. After `docker compose down -v` followed by `up -d` there were 0 books. The data lives in MongoDB, not in the Node process, and the named volume `mongo-data` mounted at `/data/db` in `compose.yaml` keeps it: `down` removes the container but not the volume, while `-v` removes the volume too.

2. **unique.** Creating the same book twice gave `MongoServerError` with code `11000` (`keyPattern: { title: 1, author: 1 }`); it is not a Mongoose `ValidationError`. `unique` is not a validator but an instruction to build a database index: Mongoose cannot know about other documents when it validates one, only the database can compare them atomically. My `translateDbError` helper checks `err.code === 11000` and answers 409 with a message chosen from `keyPattern` (book or author).

3. **Update validators.** `findByIdAndUpdate(id, { year: <50 years in the future> })` with no options **saved the invalid year** (2076). With `runValidators: true` it was rejected with `ValidationError`, and with find → change → `save()` as well. A second observation: with `runValidators: true`, `{ rating: 3 }` on a book that *was* read was also rejected by the rating rule, because inside an update validator `this` is not the document, so my rule that reads `this.read` cannot work. That is why the assignment asks for `save()`: the whole document is validated, with the real `this`, the defaults and the `pre('validate')` hook.

4. **Not found vs invalid.** A malformed id (`not-an-id`) cannot be converted to an ObjectId: Mongoose throws a `CastError` (`Cast to ObjectId failed`) and my API answers 400 (I check with `mongoose.isObjectIdOrHexString` first, so the database is not even asked). A well-formed id that matches nothing is a normal query that returns `null`; the API answers 404. The first is a mistake in the request, the second is a valid question with the answer "no such book".

5. **Embedding vs referencing.** Tags belong to exactly one book, are small, and are always shown with it, so embedding them means one read and no joins. Authors are shared by many books and have their own resource (list, rename, delete), so a reference keeps one copy to change. If tags became shared objects with their own pages and a rename feature, I would reference them. If the author's name had to stay as it was when the book was added (a historical record), I would embed a copy.

6. **Integrity and populate.** In a scratch script I deleted an author who still had books (what the route would do without its check) and requested one of his books: the book still existed but `"author": null`, so the client would show a book with no author. `populate` for a list of ten books sends **two** queries, not eleven: `books.find({})` and then one `authors.find({ _id: { $in: [...] } })` with all the ids (seen with Mongoose's `debug` output).

7. **Secrets and configuration.** The connection string appears in `server/.env` (not committed, listed in `.gitignore`), in `server/.env.example` (committed, placeholder value only) and as the default inside `server.js` and `seed.js` (the local address without a password). A classmate or a hosted database changes only `MONGODB_URI` in their own `.env` (or the environment variable of the host); no code is edited.

## Self-study notes

- **Case-insensitive uniqueness:** I used a unique compound index with a collation (`{ locale: 'en', strength: 2 }`). `getIndexes()` shows the collation, and the 409 for `"the hobbit"` / `"ANIMAL FARM"` proves it. The queries that sort by title also pass the same collation. The alternative is an extra normalised field (for example `titleLower`) kept by the schema.
- **Statistics with aggregation:** `/api/stats` uses two `$group` pipelines (totals with `$sum`/`$avg`, and counts per genre) instead of loading every book into JavaScript, so the work is done by the database and memory stays constant when there are many books. `$avg` over only `null` ratings returns `null`, which matches the required `averageRating: null`.
- **`isValidObjectId` vs `isObjectIdOrHexString`:** `isObjectIdOrHexString` is strict: it accepts an ObjectId instance or a string of exactly 24 hex characters. `isValidObjectId` is looser by design (older Mongoose versions accepted any 12-character string or any number). In this Mongoose version (9.x) my test gave `false` for both on `'abcdefghijkl'` and on `12345`; I still use the strict one so the rule does not depend on the version.
- **Query logging:** `mongoose.set('debug', true)` (here behind `MONGOOSE_DEBUG=true`) prints each query. It showed that `populate` is a second query with `$in`, not a join.
- **`lean()`:** it returns plain objects instead of Mongoose documents, so the schema's `toJSON` transform is **not** applied. My test showed the lean result still has `_id` and `__v` and no `id`. I did not use `lean()` in the routes for this reason (a lean response would leak `_id`).
- **MongoDB logs:** `docker compose logs mongo` (add `--tail 20` or `-f`) shows the connections opening and closing and server messages.

## Challenges

- The unique rule had to ignore case, which a plain `unique: true` does not do; the fix was a collation on the index. A collation on the index also needs the same collation on the query to use it for sorting.
- The `rating` rule depends on `read`. A path validator alone is not enough when only `read` changes, so I added a `pre('validate')` hook that marks `rating` as modified. Update validators (`findByIdAndUpdate`) cannot see the document at all, which is why PATCH and PUT use `save()`.
- `X-Total-Count` is invisible to browser code unless the server lists it in `Access-Control-Expose-Headers`; `cors` needs the `exposedHeaders` option.
- The client has to leave a page that became empty after deleting its last book; the list effect checks this and goes back one page.
- A malformed id, a missing id, a duplicate and a validation failure all arrive as different error types; translating them in one helper kept the routes short.
