// In-memory data store for books. All access to the data goes through here.
// Every function is async and simulates a slow data source.
// The stored array and its objects are never changed in place:
// each change builds a new array (and new objects) and replaces the reference.

const SEED_BOOKS = [
  { id: 1, title: 'The Hobbit', author: 'J.R.R. Tolkien', year: 1937, genre: 'fantasy', read: true, rating: 5 },
  { id: 2, title: '1984', author: 'George Orwell', year: 1949, genre: 'fiction', read: true, rating: 4 },
  { id: 3, title: 'A Brief History of Time', author: 'Stephen Hawking', year: 1988, genre: 'science', read: false, rating: null },
  { id: 4, title: 'Sapiens', author: 'Yuval Noah Harari', year: 2011, genre: 'history', read: true, rating: 4 },
  { id: 5, title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'fiction', read: false, rating: null },
  { id: 6, title: 'The Name of the Wind', author: 'Patrick Rothfuss', year: 2007, genre: 'fantasy', read: true, rating: 5 },
  { id: 7, title: 'Educated', author: 'Tara Westover', year: 2018, genre: 'non-fiction', read: false, rating: null },
];

let books = SEED_BOOKS;
let nextId = SEED_BOOKS.length + 1;

const DELAY_MS = 50;
const delay = (ms = DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getAll() {
  await delay();
  return books;
}

const compareBy = {
  title: (a, b) => a.title.localeCompare(b.title, 'en', { sensitivity: 'base' }),
  author: (a, b) => a.author.localeCompare(b.author, 'en', { sensitivity: 'base' }),
  year: (a, b) => a.year - b.year,
  rating: (a, b) => a.rating - b.rating,
};

// Filters, sorts and pages a copy of the books. The stored array is never sorted.
// options: { genre, read, q, sort, order, limit, page } (already validated)
export async function list({ genre, read, q, sort, order, limit, page }) {
  await delay();

  const filtered = books.filter(
    (book) =>
      (genre === undefined || book.genre === genre) &&
      (read === undefined || book.read === read) &&
      (q === undefined ||
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q)),
  );

  const direction = order === 'desc' ? -1 : 1;
  const sorted = [...filtered].sort((a, b) => {
    if (sort === 'rating') {
      // Books without a rating always go last, in both directions.
      if (a.rating === null && b.rating === null) return a.id - b.id;
      if (a.rating === null) return 1;
      if (b.rating === null) return -1;
    }
    const result = sort ? compareBy[sort](a, b) : a.id - b.id;
    return result !== 0 ? direction * result : a.id - b.id;
  });

  const start = (page - 1) * limit;
  return sorted.slice(start, start + limit);
}

export async function getById(id) {
  await delay();
  return books.find((book) => book.id === id) ?? null;
}

// Returns true if another book (not excludeId) has the same title and author,
// compared case-insensitively.
export async function isDuplicate(title, author, excludeId = null) {
  await delay();
  const t = title.trim().toLowerCase();
  const a = author.trim().toLowerCase();
  return books.some(
    (book) =>
      book.id !== excludeId &&
      book.title.toLowerCase() === t &&
      book.author.toLowerCase() === a,
  );
}

export async function create(data) {
  await delay();
  const book = { id: nextId, ...data };
  nextId += 1;
  books = [...books, book];
  return book;
}

// Replaces the book with the given id by a new object. Returns null if missing.
export async function replace(id, data) {
  await delay();
  if (!books.some((book) => book.id === id)) return null;
  const updated = { id, ...data };
  books = books.map((book) => (book.id === id ? updated : book));
  return updated;
}

// Removes the book with the given id. Returns true if a book was removed.
export async function remove(id) {
  await delay();
  const remaining = books.filter((book) => book.id !== id);
  if (remaining.length === books.length) return false;
  books = remaining;
  return true;
}
