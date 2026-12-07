import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import Book, { GENRES } from './models/Book.js';
import Author from './models/Author.js';
import './config.js'; // checks JWT_SECRET and exits before the server starts if it is weak
import { requestLogger } from './middleware/requestLogger.js';

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

// Set MONGOOSE_DEBUG=true to print every query Mongoose sends (see README, self-study).
if (process.env.MONGOOSE_DEBUG === 'true') {
  mongoose.set('debug', true);
}

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// ---------- Helpers ----------

// Translates a database error into { status, body }, or returns null when the
// error is not one we expect (it is then passed on as a real server error).
function translateDbError(err) {
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((fieldError) => fieldError.message);
    return { status: 400, body: { error: 'Validation failed', details } };
  }
  if (err instanceof mongoose.Error.CastError) {
    return { status: 400, body: { error: `Invalid value for "${err.path}"` } };
  }
  if (err.code === 11000) {
    // keyPattern names the fields of the unique index that was violated.
    const message =
      'title' in (err.keyPattern ?? {})
        ? 'A book with this title and author already exists'
        : 'An author with this name already exists';
    return { status: 409, body: { error: message } };
  }
  return null;
}

// Wraps every route: awaits the async handler and answers with exactly one response.
// Known database errors become 400/409 here; anything else reaches the error middleware.
const route = (handler) => async (req, res, next) => {
  try {
    await handler(req, res);
  } catch (err) {
    const translated = translateDbError(err);
    if (translated && !res.headersSent) {
      return res.status(translated.status).json(translated.body);
    }
    next(err);
  }
};

// A well-formed id is exactly 24 hexadecimal characters.
const isValidId = (id) => mongoose.isObjectIdOrHexString(id);

const sendInvalidId = (res, id) =>
  res.status(400).json({ error: `Invalid id "${id}": the id must be a 24-character hexadecimal string` });

// Returns an error message when the value is not the id of an existing author.
async function checkAuthor(value) {
  if (typeof value !== 'string' || !isValidId(value)) {
    return '"author" must be the id of an existing author';
  }
  if (!(await Author.exists({ _id: value }))) {
    return `Author with id ${value} does not exist`;
  }
  return null;
}

const BOOK_FIELDS = ['title', 'author', 'year', 'genre', 'read', 'rating', 'tags'];
const AUTHOR_FIELDS = ['name', 'born'];

// Copies only the known fields that were sent (unknown fields and any "id" are ignored).
const pick = (body, fields) =>
  Object.fromEntries(fields.filter((field) => field in body).map((field) => [field, body[field]]));

const sendBodyError = (res) =>
  res.status(400).json({ error: 'The request body must be a JSON object' });

// ---------- App ----------

const app = express();

// First, so every request is logged, including preflights, 401s and 404s.
app.use(requestLogger);

// Only the React client's exact origin is allowed (never '*').
// X-Total-Count and Location are exposed so the browser code may read them.
app.use(cors({ origin: CLIENT_ORIGIN, exposedHeaders: ['X-Total-Count', 'Location'] }));

// Parse JSON request bodies. Must be registered before the routes.
app.use(express.json());

// ---------- Authors ----------

app.get('/api/authors', route(async (req, res) => {
  const authors = await Author.find().sort({ name: 1 }).collation({ locale: 'en', strength: 2 });
  res.json(authors);
}));

app.get('/api/authors/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);

  const author = await Author.findById(req.params.id);
  if (!author) {
    return res.status(404).json({ error: `Author with id ${req.params.id} not found` });
  }
  res.json(author);
}));

app.post('/api/authors', route(async (req, res) => {
  if (!isPlainObject(req.body)) return sendBodyError(res);

  const author = await Author.create(pick(req.body, AUTHOR_FIELDS));
  res.status(201).location(`/api/authors/${author.id}`).json(author);
}));

// PATCH: find -> change -> save(), so the whole author is validated by Mongoose.
app.patch('/api/authors/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);
  if (!isPlainObject(req.body)) return sendBodyError(res);

  const author = await Author.findById(req.params.id);
  if (!author) {
    return res.status(404).json({ error: `Author with id ${req.params.id} not found` });
  }

  author.set(pick(req.body, AUTHOR_FIELDS));
  await author.save();
  res.json(author);
}));

// Referential integrity is protected here: MongoDB would happily delete the author.
app.delete('/api/authors/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);

  const author = await Author.findById(req.params.id);
  if (!author) {
    return res.status(404).json({ error: `Author with id ${req.params.id} not found` });
  }

  const bookCount = await Book.countDocuments({ author: author._id });
  if (bookCount > 0) {
    return res.status(409).json({
      error: `Author "${author.name}" still has ${bookCount} book(s); delete or change them first`,
    });
  }

  await author.deleteOne();
  res.status(204).end();
}));

// ---------- Statistics ----------

// Computed from the database on every request with the aggregation pipeline.
app.get('/api/stats', route(async (req, res) => {
  const [totals, genres] = await Promise.all([
    Book.aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          read: { $sum: { $cond: ['$read', 1, 0] } },
          averageRating: { $avg: '$rating' },
        },
      },
    ]),
    Book.aggregate([{ $group: { _id: '$genre', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
  ]);

  const { total = 0, read = 0, averageRating = null } = totals[0] ?? {};

  res.json({
    total,
    read,
    unread: total - read,
    averageRating: averageRating === null ? null : Math.round(averageRating * 10) / 10,
    byGenre: Object.fromEntries(genres.map(({ _id, count }) => [_id, count])),
  });
}));

// ---------- Books ----------

const QUERY_PARAMS = ['genre', 'read', 'author', 'tag', 'q', 'sort', 'order', 'limit', 'page'];
const SORT_FIELDS = ['title', 'year', 'rating', 'createdAt'];

// Validates the query options of GET /api/books and returns them with defaults.
// Unknown parameters, repeated parameters and invalid values are all errors.
function parseListQuery(query) {
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_PARAMS.includes(key)) {
      return { error: `Unknown query parameter "${key}". Allowed: ${QUERY_PARAMS.join(', ')}` };
    }
    if (typeof value !== 'string') {
      return { error: `Query parameter "${key}" must be given only once` };
    }
  }

  const { genre, read, author, tag, q, sort = 'createdAt', order = 'asc', limit = '10', page = '1' } = query;

  if (genre !== undefined && !GENRES.includes(genre)) {
    return { error: `"genre" must be one of: ${GENRES.join(', ')}` };
  }
  if (read !== undefined && read !== 'true' && read !== 'false') {
    return { error: '"read" must be true or false' };
  }
  if (author !== undefined && !isValidId(author)) {
    return { error: '"author" must be a valid author id' };
  }
  if (!SORT_FIELDS.includes(sort)) {
    return { error: `"sort" must be one of: ${SORT_FIELDS.join(', ')}` };
  }
  if (order !== 'asc' && order !== 'desc') {
    return { error: '"order" must be asc or desc' };
  }
  if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 50) {
    return { error: '"limit" must be an integer from 1 to 50' };
  }
  if (!/^[1-9]\d*$/.test(page)) {
    return { error: '"page" must be a positive integer' };
  }

  const filter = {};
  if (genre !== undefined) filter.genre = genre;
  if (read !== undefined) filter.read = read === 'true';
  if (author !== undefined) filter.author = author;
  if (tag !== undefined && tag.trim() !== '') filter.tags = tag.trim().toLowerCase();
  if (q !== undefined && q.trim() !== '') {
    // Escape the text so characters such as "." or "(" are not read as regex syntax.
    const escaped = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: escaped, $options: 'i' };
  }

  return {
    filter,
    sort: { [sort]: order === 'desc' ? -1 : 1, _id: 1 },
    limit: Number(limit),
    page: Number(page),
  };
}

app.get('/api/books', route(async (req, res) => {
  const options = parseListQuery(req.query);
  if (options.error) {
    return res.status(400).json({ error: options.error });
  }

  // The page and the total number of matching books are requested at the same time.
  const [books, total] = await Promise.all([
    Book.find(options.filter)
      .collation({ locale: 'en', strength: 2 })
      .sort(options.sort)
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .populate('author', 'name'),
    Book.countDocuments(options.filter),
  ]);

  res.set('X-Total-Count', String(total)).json(books);
}));

app.get('/api/books/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);

  const book = await Book.findById(req.params.id).populate('author', 'name');
  if (!book) {
    return res.status(404).json({ error: `Book with id ${req.params.id} not found` });
  }
  res.json(book);
}));

app.post('/api/books', route(async (req, res) => {
  if (!isPlainObject(req.body)) return sendBodyError(res);

  const data = pick(req.body, BOOK_FIELDS);
  if (data.author !== undefined) {
    const authorError = await checkAuthor(data.author);
    if (authorError) return res.status(400).json({ error: authorError });
  }

  const book = await Book.create(data);
  await book.populate('author', 'name');
  res.status(201).location(`/api/books/${book.id}`).json(book);
}));

// PUT replaces the whole book: omitted optional fields return to their defaults.
app.put('/api/books/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);
  if (!isPlainObject(req.body)) return sendBodyError(res);

  const book = await Book.findById(req.params.id);
  if (!book) {
    return res.status(404).json({ error: `Book with id ${req.params.id} not found` });
  }

  const data = pick(req.body, BOOK_FIELDS);
  if (data.author !== undefined) {
    const authorError = await checkAuthor(data.author);
    if (authorError) return res.status(400).json({ error: authorError });
  }

  book.set({
    title: data.title,
    author: data.author,
    year: data.year,
    genre: data.genre ?? 'other',
    read: data.read ?? false,
    rating: data.rating ?? null,
    tags: data.tags ?? [],
  });
  await book.save();
  await book.populate('author', 'name');
  res.json(book);
}));

// PATCH changes only the fields sent; find -> change -> save() validates the whole book.
app.patch('/api/books/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);
  if (!isPlainObject(req.body)) return sendBodyError(res);

  const book = await Book.findById(req.params.id);
  if (!book) {
    return res.status(404).json({ error: `Book with id ${req.params.id} not found` });
  }

  const changes = pick(req.body, BOOK_FIELDS);
  if (changes.author !== undefined) {
    const authorError = await checkAuthor(changes.author);
    if (authorError) return res.status(400).json({ error: authorError });
  }

  book.set(changes);
  await book.save();
  await book.populate('author', 'name');
  res.json(book);
}));

app.delete('/api/books/:id', route(async (req, res) => {
  if (!isValidId(req.params.id)) return sendInvalidId(res, req.params.id);

  const book = await Book.findByIdAndDelete(req.params.id);
  if (!book) {
    return res.status(404).json({ error: `Book with id ${req.params.id} not found` });
  }

  // 204 No Content: end the response without a body.
  res.status(204).end();
}));

// Deliberately throws inside an async handler to prove the error middleware works.
app.get('/api/crash', route(async () => {
  await Book.countDocuments();
  throw new Error('Deliberate crash for testing the error middleware');
}));

// ---------- 404 fallback and error handling ----------

// Any /api request that matched no route above.
app.use('/api', (req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Error-handling middleware: four parameters, registered after all routes.
app.use((err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // express.json() could not parse the body.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON in request body' });
  }

  // Other client errors raised by express.json(), e.g. a body that is too large.
  if (err.expose && err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }

  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});

// ---------- Start: connect first, then listen ----------

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  // Make sure the unique indexes exist before the first request is accepted.
  await Promise.all([Book.init(), Author.init()]);
} catch (err) {
  console.error(`Could not connect to MongoDB (${err.message}).`);
  console.error('Is the database running? Try: docker compose up -d');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`Reading List API running on http://localhost:${PORT}`);
  console.log(`Allowed client origin: ${CLIENT_ORIGIN}`);
});
