import express from 'express';
import cors from 'cors';
import * as store from './booksStore.js';
import { parseId, validateBook } from './validate.js';

const PORT = process.env.PORT || 3000;
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const app = express();

// Only the React client's exact origin is allowed (never '*').
app.use(cors({ origin: CLIENT_ORIGIN }));

// Parse JSON request bodies. Must be registered before the routes.
app.use(express.json());

// ---------- Books routes ----------

app.get('/api/books', async (req, res) => {
  const books = await store.getAll();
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

app.listen(PORT, () => {
  console.log(`Reading List API running on http://localhost:${PORT}`);
  console.log(`Allowed client origin: ${CLIENT_ORIGIN}`);
});
