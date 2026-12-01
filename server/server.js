import express from 'express';
import cors from 'cors';
import * as store from './booksStore.js';
import { parseId, validateBook, mergeChanges, validateListQuery } from './validate.js';

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();

// Only the React client's exact origin is allowed (never '*').
app.use(cors({ origin: CLIENT_ORIGIN }));

// Parse JSON request bodies. Must be registered before the routes.
app.use(express.json());

// ---------- Books routes ----------

// ---------- Statistics ----------

// Computed from the current data on every request; never stored separately.
app.get('/api/stats', async (req, res) => {
  const books = await store.getAll();

  const read = books.filter((book) => book.read).length;
  const ratings = books.map((book) => book.rating).filter((rating) => rating !== null);
  const averageRating =
    ratings.length === 0
      ? null
      : Math.round((ratings.reduce((sum, r) => sum + r, 0) / ratings.length) * 10) / 10;

  // Only genres that have at least one book appear.
  const byGenre = books.reduce(
    (counts, book) => ({ ...counts, [book.genre]: (counts[book.genre] ?? 0) + 1 }),
    {},
  );

  res.json({
    total: books.length,
    read,
    unread: books.length - read,
    averageRating,
    byGenre,
  });
});

// Query options: genre, read, q, sort, order, limit, page (see validate.js).
app.get('/api/books', async (req, res) => {
  const options = validateListQuery(req.query);
  if (options.error) {
    return res.status(400).json({ error: options.error });
  }

  const books = await store.list(options.value);
  res.json(books);
});

app.get('/api/books/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (id.error) {
    return res.status(400).json({ error: id.error });
  }

  const book = await store.getById(id.value);
  if (!book) {
    return res.status(404).json({ error: `Book with id ${id.value} not found` });
  }

  res.json(book);
});

app.post('/api/books', async (req, res) => {
  const result = validateBook(req.body);
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const { title, author } = result.value;
  if (await store.isDuplicate(title, author)) {
    return res
      .status(409)
      .json({ error: `A book titled "${title}" by ${author} already exists` });
  }

  const book = await store.create(result.value);
  res.status(201).location(`/api/books/${book.id}`).json(book);
});

// PUT replaces the whole book: the body must be a complete, valid book.
app.put('/api/books/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (id.error) {
    return res.status(400).json({ error: id.error });
  }

  const result = validateBook(req.body);
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  if (!(await store.getById(id.value))) {
    return res.status(404).json({ error: `Book with id ${id.value} not found` });
  }

  const { title, author } = result.value;
  if (await store.isDuplicate(title, author, id.value)) {
    return res
      .status(409)
      .json({ error: `A book titled "${title}" by ${author} already exists` });
  }

  const book = await store.replace(id.value, result.value);
  res.json(book);
});

// PATCH changes only the fields sent; the merged book must still be valid.
app.patch('/api/books/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (id.error) {
    return res.status(400).json({ error: id.error });
  }

  const existing = await store.getById(id.value);
  if (!existing) {
    return res.status(404).json({ error: `Book with id ${id.value} not found` });
  }

  const merged = mergeChanges(existing, req.body);
  if (merged.error) {
    return res.status(400).json({ error: merged.error });
  }

  const result = validateBook(merged.value);
  if (result.error) {
    return res.status(400).json({ error: result.error });
  }

  const { title, author } = result.value;
  if (await store.isDuplicate(title, author, id.value)) {
    return res
      .status(409)
      .json({ error: `A book titled "${title}" by ${author} already exists` });
  }

  const book = await store.replace(id.value, result.value);
  res.json(book);
});

app.delete('/api/books/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (id.error) {
    return res.status(400).json({ error: id.error });
  }

  const removed = await store.remove(id.value);
  if (!removed) {
    return res.status(404).json({ error: `Book with id ${id.value} not found` });
  }

  // 204 No Content: end the response without a body.
  res.status(204).end();
});

// Deliberately throws inside an async handler to prove the error middleware works.
// Express 5 forwards the rejected promise to the error middleware by itself.
app.get('/api/crash', async () => {
  await store.getAll();
  throw new Error('Deliberate crash for testing the error middleware');
});

// ---------- 404 fallback and error handling ----------

// Any /api request that matched no route above. No '*' wildcard (Express 4 style).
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

app.listen(PORT, () => {
  console.log(`Reading List API running on http://localhost:${PORT}`);
  console.log(`Allowed client origin: ${CLIENT_ORIGIN}`);
});
