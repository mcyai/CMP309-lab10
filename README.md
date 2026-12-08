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

Every request below was run against the real server and a freshly seeded database (`npm run seed`, then `npm run seed-admin`). Each one uses `curl --include`, so the status line and the headers are part of the evidence. To keep this README readable, the headers `X-Powered-By`, `Access-Control-*`, `Vary`, `ETag`, `Date`, `Connection`, `Keep-Alive` and `Content-Length` are left out of the output (they are identical in every response); the status line, the other headers and the body are shown as received. Ids and timestamps differ on every run.

Variables used in the commands (obtained from a login, see 5): `$EV` is the token of the account registered in 1, `$ADA` and `$GRACE` are tokens of the two seeded users, `$ADMIN` is the token of `admin@example.com`. In the seeded database Ada owns 4 books and Grace owns 5.

```bash
B=http://localhost:3000
TOKEN=$(curl -s -X POST $B/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","password":"<SEED_PASSWORD>"}' | sed 's/.*"token":"\([^"]*\)".*/\1/')
```

### 1. 201 – register. The body also contains `"role": "admin"`, which is ignored: the new account is a `user`, and the response has no password and no hash

```bash
curl --include -X POST $B/api/auth/register -H "Content-Type: application/json" \
  -d '{"email":"Evidence.User@Example.com","password":"correct-horse-battery","role":"admin"}'
```

```text
HTTP/1.1 201 Created
Content-Type: application/json; charset=utf-8

{"email":"evidence.user@example.com","role":"user","createdAt":"2026-12-08T13:04:38.756Z","updatedAt":"2026-12-08T13:04:38.756Z","id":"6b1800660377ed2aac77dd91"}
```

The e-mail was stored trimmed and in lower case.

### 2. 409 – the same e-mail again (different letter case); the answer comes from the unique index on `email`

```bash
curl --include -X POST $B/api/auth/register -H "Content-Type: application/json" \
  -d '{"email":"evidence.user@example.com","password":"another-password-1"}'
```

```text
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":"An account with this e-mail already exists"}
```

### 3. 400 – invalid e-mail

```bash
curl --include -X POST $B/api/auth/register -H "Content-Type: application/json" \
  -d '{"email":"not-an-email","password":"correct-horse-battery"}'
```

```text
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"Validation failed","details":["\"email\" must be a valid e-mail address"]}
```

### 4. 400 – password shorter than 8 characters

```bash
curl --include -X POST $B/api/auth/register -H "Content-Type: application/json" \
  -d '{"email":"short@example.com","password":"abc"}'
```

```text
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"Validation failed","details":["\"password\" must be at least 8 characters long"]}
```

### 5. 200 – login: the answer is a token and the user. The token is a JWT: three Base64url parts (header, payload, signature) separated by dots

```bash
curl --include -X POST $B/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"evidence.user@example.com","password":"correct-horse-battery"}'
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"token":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyb2xlIjoidXNlciIsImlhdCI6MTc5NjczNTA3OSwiZXhwIjoxNzk2NzM4Njc5LCJzdWIiOiI2YjE4MDA2NjAzNzdlZDJhYWM3N2RkOTEifQ.Emz1b3_-PeSJYJ9SmE9JWFMnePYOWD4-rgceyr4bSgo","user":{"email":"evidence.user@example.com","role":"user","createdAt":"2026-12-08T13:04:38.756Z","updatedAt":"2026-12-08T13:04:38.756Z","id":"6b1800660377ed2aac77dd91"}}
```

The payload decodes to `{"role":"user","iat":1796735079,"exp":1796738679,"sub":"6b1800660377ed2aac77dd91"}`: the user id is the subject, and the token lives for one hour (`exp - iat = 3600`). Note that there is no password and no e-mail inside the token: the payload is only encoded, anybody can read it.

### 6. 401 – wrong password, and 7. 401 – an e-mail that does not exist: the two answers are identical (same status, same header, same message), so the response does not reveal which e-mails have an account

```bash
curl --include -X POST $B/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"evidence.user@example.com","password":"wrong-password-123"}'
curl --include -X POST $B/api/auth/login -H "Content-Type: application/json" \
  -d '{"email":"nobody@example.com","password":"wrong-password-123"}'
```

```text
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Invalid e-mail or password"}
```

```text
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Invalid e-mail or password"}
```

### 8. 200 – `GET /api/me` with the token, and 9. 401 – the same request without the `Authorization` header

```bash
curl --include $B/api/me -H "Authorization: Bearer $EV"
curl --include $B/api/me
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"email":"evidence.user@example.com","role":"user","createdAt":"2026-12-08T13:04:38.756Z","updatedAt":"2026-12-08T13:04:38.756Z","id":"6b1800660377ed2aac77dd91"}
```

```text
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication required"}
```

### 10. 401 – a tampered token: the payload of `$EV` was decoded, `"role":"user"` was changed to `"admin"`, it was encoded again, and the **old signature** was kept

```bash
H=$(echo $EV | cut -d. -f1); P=$(echo $EV | cut -d. -f2); S=$(echo $EV | cut -d. -f3)
# NEWP = Base64url of {"role":"admin","iat":...,"exp":...,"sub":"..."} (same fields, role changed)
curl --include $B/api/me -H "Authorization: Bearer $H.$NEWP.$S"
```

```text
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication required"}
```

The signature is an HMAC of `header.payload` made with the server's secret. Changing the payload changes the HMAC the server computes, so it no longer matches the signature that came with the token. Without the secret nobody can produce a matching one.

### 11. 401 – an expired token: signed with the **real** secret but with `expiresIn: -60` (it expired a minute before it was made), so only the expiry is wrong

```bash
cd server
EXPIRED=$(node --env-file=.env -e "import('jsonwebtoken').then(({default:j}) => console.log(j.sign({role:'user'}, process.env.JWT_SECRET, {algorithm:'HS256', subject:'6b1800660377ed2aac77dd91', expiresIn:-60})))")
curl --include $B/api/me -H "Authorization: Bearer $EXPIRED"
```

```text
HTTP/1.1 401 Unauthorized
WWW-Authenticate: Bearer
Content-Type: application/json; charset=utf-8

{"error":"Authentication required"}
```

A garbage token (`Bearer not.a.token`) and a wrong scheme (`Authorization: Basic abc`) give exactly the same answer. The client never learns whether the token was missing, malformed, forged or expired; the server only needs to know that it is not valid. (The React client shows "Your session has expired. Please log in again." because it knows it *had* a token when it got a 401.)

### 12. 200 – Ada's books and 13. 200 – Grace's books (`limit=2&sort=title`): the same request gives different books, and `X-Total-Count` is 4 for Ada and 5 for Grace

```bash
curl --include "$B/api/books?limit=2&sort=title" -H "Authorization: Bearer $ADA"
curl --include "$B/api/books?limit=2&sort=title" -H "Authorization: Bearer $GRACE"
```

```text
HTTP/1.1 200 OK
X-Total-Count: 4
Content-Type: application/json; charset=utf-8

[{"title":"1984","author":{"name":"George Orwell","id":"6b18005562f4a768fe89b5d9"},"owner":"6b18005562f4a768fe89b5d5","year":1949,"genre":"fiction","read":true,"rating":4,"tags":["dystopia","classic"],"createdAt":"2026-12-08T13:04:21.051Z","updatedAt":"2026-12-08T13:04:21.051Z","id":"6b18005562f4a768fe89b5e0"},{"title":"A Brief History of Time","author":{"name":"Stephen Hawking","id":"6b18005562f4a768fe89b5da"},"owner":"6b18005562f4a768fe89b5d5","year":1988,"genre":"science","read":false,"rating":null,"tags":["physics"],"createdAt":"2026-12-08T13:04:21.051Z","updatedAt":"2026-12-08T13:04:21.051Z","id":"6b18005562f4a768fe89b5e1"}]
```

```text
HTTP/1.1 200 OK
X-Total-Count: 5
Content-Type: application/json; charset=utf-8

[{"title":"1984","author":{"name":"George Orwell","id":"6b18005562f4a768fe89b5d9"},"owner":"6b18005562f4a768fe89b5d6","year":1949,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-12-08T13:04:21.051Z","updatedAt":"2026-12-08T13:04:21.051Z","id":"6b18005562f4a768fe89b5e2"},{"title":"Animal Farm","author":{"name":"George Orwell","id":"6b18005562f4a768fe89b5d9"},"owner":"6b18005562f4a768fe89b5d6","year":1945,"genre":"fiction","read":true,"rating":4,"tags":[],"createdAt":"2026-12-08T13:04:21.051Z","updatedAt":"2026-12-08T13:04:21.051Z","id":"6b18005562f4a768fe89b5e3"}]
```

Both users own a book called "1984" (different ids, different owners, different `read`/`rating`): the unique index is per owner.

### 14. 404 – Grace asks for, and 15. 404 – tries to delete, Ada's book "The Hobbit" (id `6b18005562f4a768fe89b5de`). The id exists, but the answer is the same as for an id that does not exist

```bash
curl --include $B/api/books/6b18005562f4a768fe89b5de -H "Authorization: Bearer $GRACE"
curl --include -X DELETE $B/api/books/6b18005562f4a768fe89b5de -H "Authorization: Bearer $GRACE"
```

```text
HTTP/1.1 404 Not Found
Content-Type: application/json; charset=utf-8

{"error":"Book with id 6b18005562f4a768fe89b5de not found"}
```

The second request gives the same 404 and the book is still there: Ada reads it right afterwards with 200.

```bash
curl --include $B/api/books/6b18005562f4a768fe89b5de -H "Authorization: Bearer $ADA"
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"title":"The Hobbit","author":{"name":"J.R.R. Tolkien","id":"6b18005562f4a768fe89b5d8"},"owner":"6b18005562f4a768fe89b5d5","year":1937,"genre":"fantasy","read":true,"rating":5,"tags":["classic","adventure"],"createdAt":"2026-12-08T13:04:21.050Z","updatedAt":"2026-12-08T13:04:21.050Z","id":"6b18005562f4a768fe89b5de"}
```

### 16. 201 – Grace creates a book and puts `"owner": "<Ada's id>"` in the body. The owner of the new book is Grace (`…5d6`), not Ada (`…5d5`): the owner always comes from the token

```bash
curl --include -X POST $B/api/books -H "Content-Type: application/json" -H "Authorization: Bearer $GRACE" \
  -d '{"title":"Owner Test","author":"6b18005562f4a768fe89b5d8","year":2000,"genre":"fiction","owner":"6b18005562f4a768fe89b5d5"}'
```

```text
HTTP/1.1 201 Created
Location: /api/books/6b1800850377ed2aac77dd96
Content-Type: application/json; charset=utf-8

{"title":"Owner Test","author":{"name":"J.R.R. Tolkien","id":"6b18005562f4a768fe89b5d8"},"owner":"6b18005562f4a768fe89b5d6","year":2000,"genre":"fiction","read":false,"rating":null,"tags":[],"createdAt":"2026-12-08T13:05:09.050Z","updatedAt":"2026-12-08T13:05:09.050Z","id":"6b1800850377ed2aac77dd96"}
```

### 17. 200 – `GET /api/stats` for Ada and 18. 200 – for Grace (after the book above): each user gets statistics of their own books only

```bash
curl --include $B/api/stats -H "Authorization: Bearer $ADA"
curl --include $B/api/stats -H "Authorization: Bearer $GRACE"
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":4,"read":2,"unread":2,"averageRating":4.5,"byGenre":{"fantasy":2,"fiction":1,"science":1}}
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"total":6,"read":2,"unread":4,"averageRating":3.5,"byGenre":{"fiction":4,"history":1,"non-fiction":1}}
```

### 19. 201 – a normal user may add an author; 20. 403 – the same user may not delete (21. nor change) it

```bash
curl --include -X POST $B/api/authors -H "Content-Type: application/json" -H "Authorization: Bearer $EV" \
  -d '{"name":"Evidence Author","born":1970}'
curl --include -X DELETE $B/api/authors/6b1800850377ed2aac77dd97 -H "Authorization: Bearer $EV"
curl --include -X PATCH $B/api/authors/6b1800850377ed2aac77dd97 -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EV" -d '{"born":1971}'
```

```text
HTTP/1.1 201 Created
Location: /api/authors/6b1800850377ed2aac77dd97
Content-Type: application/json; charset=utf-8

{"name":"Evidence Author","born":1970,"createdAt":"2026-12-08T13:05:09.225Z","updatedAt":"2026-12-08T13:05:09.225Z","id":"6b1800850377ed2aac77dd97"}
```

```text
HTTP/1.1 403 Forbidden
Content-Type: application/json; charset=utf-8

{"error":"You do not have permission to do this"}
```

The PATCH gives the same 403. Note the difference with 14: here the user **is** authenticated but not allowed (403); a book of somebody else is answered with 404 so its existence is not confirmed.

### 22. 200 – the administrator changes the author; 23. 409 – the administrator deletes an author who still has books; 24. 204 – the administrator deletes the new author

```bash
curl --include -X PATCH $B/api/authors/6b1800850377ed2aac77dd97 -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN" -d '{"born":1971}'
curl --include -X DELETE $B/api/authors/6b18005562f4a768fe89b5d8 -H "Authorization: Bearer $ADMIN"
curl --include -X DELETE $B/api/authors/6b1800850377ed2aac77dd97 -H "Authorization: Bearer $ADMIN"
```

```text
HTTP/1.1 200 OK
Content-Type: application/json; charset=utf-8

{"name":"Evidence Author","born":1971,"createdAt":"2026-12-08T13:05:09.225Z","updatedAt":"2026-12-08T13:05:09.526Z","id":"6b1800850377ed2aac77dd97"}
```

```text
HTTP/1.1 409 Conflict
Content-Type: application/json; charset=utf-8

{"error":"Author \"J.R.R. Tolkien\" still has 3 book(s); delete or change them first"}
```

The 409 counts the books of **all** users (Ada has 2 of them, Grace has the one from 16).

```text
HTTP/1.1 204 No Content


```

### 25. 403 – a normal user and 26. 400 – the administrator, both deleting the malformed id `abc`: the role is checked **before** the id, so the user learns nothing about the request

```bash
curl --include -X DELETE $B/api/authors/abc -H "Authorization: Bearer $EV"
curl --include -X DELETE $B/api/authors/abc -H "Authorization: Bearer $ADMIN"
```

```text
HTTP/1.1 403 Forbidden
Content-Type: application/json; charset=utf-8

{"error":"You do not have permission to do this"}
```

```text
HTTP/1.1 400 Bad Request
Content-Type: application/json; charset=utf-8

{"error":"Invalid id \"abc\": the id must be a 24-character hexadecimal string"}
```

### mongosh

Run against the same database (`docker exec readinglist-mongo mongosh --quiet readinglist --eval '...'`). `findOne` with a filter was used so the documents match the requests above.

```js
db.users.findOne({ email: "evidence.user@example.com" })
```

```text
{
  _id: ObjectId('6b1800660377ed2aac77dd91'),
  email: 'evidence.user@example.com',
  passwordHash: '$2b$12$nHnyG2s0yvVLftpptfD44ebNd3JM.5YtLGP8qYx/dbVkZJqH9tE4a',
  role: 'user',
  createdAt: ISODate('2026-12-08T13:04:38.756Z'),
  updatedAt: ISODate('2026-12-08T13:04:38.756Z'),
  __v: 0
}
```

There is **no password field**, only `passwordHash` (the hash of a throw-away test password). Its 60 characters are `$2b$` (the bcrypt version), `12$` (the cost factor: 2^12 rounds), then 22 characters of salt and 31 characters of hash. The salt is random and stored inside the string, so two users with the same password get different hashes, and `bcrypt.compare` can read the salt and the cost back from the hash itself. The field is `select: false` in the schema and removed by `toJSON`, which is why it never appears in an API response (see 1, 5 and 8 above). The unique index on `email` is the reason request 2 gave a 409.

```js
db.books.findOne({ title: "The Hobbit" })
```

```text
{
  _id: ObjectId('6b18005562f4a768fe89b5de'),
  title: 'The Hobbit',
  author: ObjectId('6b18005562f4a768fe89b5d8'),
  owner: ObjectId('6b18005562f4a768fe89b5d5'),
  year: 1937,
  genre: 'fantasy',
  read: true,
  rating: 5,
  tags: [ 'classic', 'adventure' ],
  __v: 0,
  createdAt: ISODate('2026-12-08T13:04:21.050Z'),
  updatedAt: ISODate('2026-12-08T13:04:21.050Z')
}
```

`owner` is an `ObjectId` that points to a document in `users` (here Ada, `…5d5`), just like `author` points to `authors`. It is a reference, not a copy of the user, and it is set by the server from the token. The indexes show the per-owner rule:

```js
db.books.getIndexes()   // only the interesting fields
```

```text
[ { name: '_id_', key: { _id: 1 } },
  { name: 'owner_1_title_1_author_1', key: { owner: 1, title: 1, author: 1 }, unique: true, collation: 'en' } ]
```

The unique index of Assignment 10 (`title + author`) is gone: `Book.syncIndexes()` dropped it when the server started. If it had stayed, Grace could not have added "1984" because Ada already owned it.

### Preflight (OPTIONS) with the `Authorization` header

The React client is served from `http://localhost:5173` and the API lives on `http://localhost:3000`, which are different origins. `Authorization` is not one of the headers a browser may send to another origin without asking, so before every `GET /api/books` the browser first sends an **OPTIONS preflight** request. In the Network tab of the browser's developer tools the same URL therefore appears twice:

1. **`OPTIONS /api/books`** (shown as "preflight"), status **204**. Its request headers contain `Origin: http://localhost:5173`, `Access-Control-Request-Method: GET` and `Access-Control-Request-Headers: authorization`. Note that this request does **not** carry the `Authorization` header itself: it only asks whether the header will be allowed. The response headers that allowed it are `Access-Control-Allow-Origin: http://localhost:5173`, `Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE` and `Access-Control-Allow-Headers: authorization`.
2. **`GET /api/books`**, status **200**, sent only because the preflight succeeded. This one carries `Authorization: Bearer eyJ…`.

The preflight request was reproduced with curl (it is exactly what the browser sends), and the whole sequence was confirmed in a real browser (headless Microsoft Edge) in the first reasoning answer:

```bash
curl --include -X OPTIONS $B/api/books -H "Origin: http://localhost:5173" \
  -H "Access-Control-Request-Method: GET" -H "Access-Control-Request-Headers: authorization"
```

```text
HTTP/1.1 204 No Content
Access-Control-Allow-Origin: http://localhost:5173
Vary: Origin, Access-Control-Request-Headers
Access-Control-Allow-Methods: GET,HEAD,PUT,PATCH,POST,DELETE
Access-Control-Allow-Headers: authorization
Access-Control-Expose-Headers: X-Total-Count,Location
Content-Length: 0
```

The `cors` middleware answers the preflight by itself with 204 and **never calls `next()`**, so `requireAuth` is never reached: that is why it must be registered before authentication. A request from another origin (`Origin: http://evil.example`) gets no `Access-Control-Allow-Origin: http://evil.example` header (the header names only the allowed client), and a real request without a token still gets 401.

## Reasoning questions

1. **Order.** Experiment: in a scratch server I registered `requireAuth` **before** `cors`, and loaded a page from `http://localhost:5173` that calls `fetch('http://localhost:3001/api/me', { headers: { Authorization: 'Bearer …' } })` with a valid token, in headless Edge. The console printed: *"Access to fetch at 'http://localhost:3001/api/me' from origin 'http://localhost:5173' has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is present on the requested resource."*, followed by `TypeError: Failed to fetch`. The request that failed first was the **OPTIONS preflight**, and the real GET was never sent. The preflight carries no `Authorization` header, so `requireAuth` answered it with 401 (I confirmed this with curl: `401`, `WWW-Authenticate: Bearer`, no CORS header), and the browser treats a preflight without an allow-origin header as a CORS failure, hiding the real cause. With `cors` first (the order of `server.js`) the same page printed `RESULT ok {"email":"ada@example.com"}`. The token was fine in both runs: only the order changed.

2. **Hashing.** SHA-256 is made to be fast: Node did one hash in about 0.0013 ms, roughly 760,000 per second on one core (a GPU does billions), so an attacker who steals a table of SHA-256 hashes can try that many passwords per second, and unsalted hashes allow lookup tables. bcrypt is deliberately slow, adds a random salt and has a cost factor that can be raised as computers get faster. On my computer, hashing took **about 50 ms with cost 10 (50, 50, 47)**, **about 200 ms with cost 12 (190, 210, 204)** and **about 790 ms with cost 14 (804, 779, 777)**: every step of +1 doubles the work, so cost 14 is 16 times more expensive than cost 10. For an attacker that is 16 times fewer guesses per second for the same hardware; for my login route it means every login attempt costs a fixed CPU slice (about 0.2 s at cost 12, as the timings in question 5 show). That is the price of safe storage, and it also means unlimited login attempts could be used to overload the server, which is why a rate limit would be a sensible next step (not implemented here).

3. **Tampering.** I took the token of a normal user, decoded its payload, changed `"role":"user"` to `"role":"admin"`, encoded it again and kept the old signature. The server answered **401** (see 10 above), and in a script `jwt.verify` threw `JsonWebTokenError: invalid signature`: the signature is an HMAC of `header.payload` computed with the secret, so after changing the payload the HMAC the server computes no longer matches the one in the token, and only somebody who knows the secret can compute a new one. `jwt.decode` on the same forged token simply returned `role: admin`: it only Base64-decodes the payload and never checks the signature, so anybody can type anything into it. Deciding with `decode` would let every caller pick their own role. My server uses `verify` with `algorithms: ['HS256']` (a token with `alg: none` was refused with `jwt signature is required`) and in addition reads the role from the database, never from the token.

4. **Status codes.** *401:* `GET /api/me` without a token (request 9): the server does not know who is asking, and logging in can fix it. A 403 would be wrong because there is no identity to refuse, and a 404 would be wrong because the route exists. *403:* a logged-in normal user sends `DELETE /api/authors/:id` (request 20): the server knows exactly who it is and refuses; a 401 would wrongly tell the client to log in again (it already is, and a new login would not help), and a 404 would be a lie because the author exists and is not secret (authors are shared). *404:* Grace asks for Ada's book (request 14): a 403 would confirm that this id exists and belongs to somebody else, and a 401 would be wrong because Grace is properly logged in; as far as Grace is concerned, no such book exists.

5. **Login messages.** I sent six wrong-password and six unknown-e-mail logins. **Identical:** the status (401), the `WWW-Authenticate: Bearer` header and the body `{"error":"Invalid e-mail or password"}`, byte for byte. The time was almost identical too: wrong password 222, 216, 201, 203, 226 and 206 ms (average 212 ms), unknown e-mail 241, 222, 193, 209, 180 and 243 ms (average 215 ms). The spread inside one group is larger than the gap between the groups. This is because for an unknown e-mail the server still runs one bcrypt comparison against a dummy hash; a request that skips bcrypt (for example a malformed body, which answers 400) takes only about 25 ms, so without the dummy hash an attacker could tell the two cases apart by the time. **What can still leak:** the registration route. Registering an existing e-mail gives `409 An account with this e-mail already exists` (request 2), so anybody can ask which e-mails have an account. A fully private design would answer the same to everybody and send the outcome by e-mail, which this assignment does not ask for. Missing rate limiting is the other weakness: nothing stops an attacker from trying many passwords for one e-mail.

6. **Logout.** I logged in with the real React client (in a simulated browser), saved the token, and clicked **Log out**: the session was removed from `localStorage`, the login page came back, and the logout sent **0 requests** to the server. Then I sent the old token with curl: `GET /api/me` still answered **200** and returned Ada. A JWT is checked only with the secret and the expiry; the server stores nothing about issued tokens, so "logout" in this design means only that the browser forgets the token, and a copy stays valid until `exp` (one hour here). To really invalidate it, the server must remember something: a denylist of revoked token ids (`jti`) kept until they expire, or a `tokenVersion` (or `passwordChangedAt`) field in the user that is put in the token and compared on every request (`requireAuth` already loads the user, so this would cost nothing extra); another way is very short access tokens with refresh tokens that can be revoked.

7. **Token storage.** The client keeps `{ token, user }` in `localStorage` under the key `readinglist.session` (only `src/api/session.js` touches it, and `request.js` reads the token on every call). The risk is **XSS** (cross-site scripting): any script that runs on the page, for example one that came in through an unsafe dependency or injected HTML, can read `localStorage` and send the token to the attacker, who can then use it from anywhere until it expires (the logout experiment above shows that a copied token works from curl). React escapes text and I render server text as text, but I cannot promise that no script will ever run. With an `httpOnly` cookie, JavaScript cannot read the token at all, so XSS can no longer steal it (it could still make requests from the victim's browser). The new problem is **CSRF** (cross-site request forgery): browsers attach cookies automatically, so another site could trigger a request with the user's cookie, which needs `SameSite`, CSRF tokens and CORS with credentials configured exactly; a `localStorage` token is only sent when my own code adds the header.

## Self-study notes

- **Why bcrypt uses 72 bytes:** bcrypt turns the password into the key of the Blowfish cipher, whose key schedule takes at most 72 bytes; everything after that is ignored. I checked it: the hash of 72 letters "a" matched the same text with extra characters added (`true`). A silently cut password would be a trap, so registration rejects a longer one with 400. The check counts **bytes** (`Buffer.byteLength(password, 'utf8')`), not characters, because a letter like "é" is 2 bytes: 72 ASCII characters were accepted, 73 were refused, and a password of 37 "é" (37 characters but 74 bytes) was refused too. Login also treats a password over 72 bytes as a wrong password (401), because such a password could never have been registered.
- **Removing the timing difference:** if the e-mail is unknown the server would answer quickly, and a wrong password costs one bcrypt comparison, so the time tells the two apart. `passwords.js` creates one dummy hash with cost 12 when the server starts (a top-level `await`), and the login route always runs `bcrypt.compare` against either the real hash or the dummy one. The measurements in reasoning answer 5 show the two cases within noise of each other. The password check and the "does the user exist" check are combined into one answer, so even the order of the checks does not change the message.
- **Strong secret with `crypto`:** `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"` gives 48 random bytes from the operating system's secure generator, written as 64 URL-safe characters (about 384 bits). `Math.random()` is not suitable because it is predictable. The server refuses to start if `JWT_SECRET` is missing or shorter than 32 characters, and the real value lives only in the git-ignored `.env`.
- **`jwt.verify`:** `jwt.verify(token, secret, { algorithms: ['HS256'] })` throws instead of returning false. The errors I saw: `JsonWebTokenError: invalid signature` (forged), `JsonWebTokenError: invalid token` (garbage), `JsonWebTokenError: jwt signature is required` (`alg: none`), and `TokenExpiredError: jwt expired`. `TokenExpiredError` and `NotBeforeError` extend `JsonWebTokenError`, so `requireAuth` turns every `instanceof JsonWebTokenError` into a 401 and sends any other error to the error middleware as a 500 (for example when the database is down), instead of blaming the client. Pinning `algorithms` is what blocks a token that names a different algorithm, such as `none`. One more detail from the documentation: a `JWT_EXPIRES_IN` made only of digits would be read by `jsonwebtoken` as **milliseconds**, so `config.js` turns such a value into a number of seconds.
- **`WWW-Authenticate`:** an HTTP 401 answer must tell the client how to authenticate (RFC 9110). Every 401 of this API therefore carries `WWW-Authenticate: Bearer`, the scheme that matches `Authorization: Bearer <token>`. A 403 does not need it, because the client has already authenticated.
- **Expired token for a test:** `jwt.sign({ role: 'user' }, secret, { algorithm: 'HS256', subject: id, expiresIn: -60 })` produces a token whose `exp` is a minute before its `iat` (I decoded it to check). A very short `expiresIn` (for example `1`) and a `sleep` also work, but the negative value needs no waiting and signs with the real secret, so only the expiry is wrong.
- **Refresh tokens (explained only):** a short-lived access token (minutes) is sent with every request, and a long-lived refresh token, stored more carefully (for example in an httpOnly cookie) and remembered by the server, is used only to ask for a new access token. A stolen access token then stops working quickly, and the server can revoke a refresh token (logout, password change, stolen device), which solves the logout problem of question 6. The price is more code and state on the server; this assignment uses one token with a one-hour life.

## Challenges

- **bcrypt and bytes:** the limit is 72 *bytes*, not 72 characters, and a password with accents is shorter in characters than in bytes. A length check on `password.length` would have let a 37-letter "é" password through. The fix was `Buffer.byteLength`, used both in the registration rule and in the login route.
- **`expiresIn` as a digit string:** everything in `.env` is a *string*, and `jsonwebtoken` reads a numeric string such as `"3600"` as milliseconds, so tokens would live 3.6 seconds instead of an hour. `config.js` converts a digits-only value to a number.
- **The order of `cors` and `requireAuth`:** with the wrong order everything works with curl (which sends no preflight) and fails only in the browser, with an error about CORS instead of authentication. The experiment in reasoning answer 1 shows it.
- **Timing:** hiding which e-mails exist needed more than one message: a dummy hash comparison was needed so the response *time* does not tell either.
- **Old data and the old index:** the Assignment 10 index (`title + author`) would have stopped two users from owning the same book. `Book.syncIndexes()` at start-up drops it and builds `owner + title + author`; books of Assignment 10 have no `owner`, so the sample data is re-created by `npm run seed`, which now also empties `users`; `npm run seed-admin` has to be run after it.
- **A `401` in the middle of using the app:** if a token expires, several requests can fail with 401 at the same moment, and an old failing request could also log out a user who has just logged in again. `request.js` reports a 401 only if the token it sent is still the one stored, the handler is registered in a layout effect so it exists before the children's first requests, and the login page then shows "Your session has expired. Please log in again.".
- **Not exposing existence:** other people's books answer 404 (not 403), while a wrong role answers 403 and checks the role *before* the id, so a normal user learns nothing about an admin route.
- **Hiding a button is not security:** the client hides the Edit and Delete buttons from normal users, but I also forced those requests in a test and the server's 403 message was shown. The rule lives on the server.
