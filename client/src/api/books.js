// All book and statistics calls of the Reading List API.
// Components call these functions; they never build URLs or call fetch themselves.
import { request, toQueryString } from './request.js';

const bookPath = (id) => `/api/books/${encodeURIComponent(id)}`;

// params: { genre, read, author, tag, q, sort, order, limit, page }
// Returns { books, total }: the page of books and the number of matching books
// (the X-Total-Count header), which the paging controls need.
export async function getBooks(params = {}, signal) {
  const { data, headers } = await request(`/api/books${toQueryString(params)}`, { signal });
  return { books: data, total: Number(headers.get('X-Total-Count') ?? data.length) };
}

export async function getBook(id, signal) {
  return (await request(bookPath(id), { signal })).data;
}

export async function createBook(book) {
  return (await request('/api/books', { method: 'POST', body: book })).data;
}

// PUT: replaces the whole book.
export async function replaceBook(id, book) {
  return (await request(bookPath(id), { method: 'PUT', body: book })).data;
}

// PATCH: changes only the given fields.
export async function updateBook(id, changes) {
  return (await request(bookPath(id), { method: 'PATCH', body: changes })).data;
}

export async function deleteBook(id) {
  await request(bookPath(id), { method: 'DELETE' });
}

export async function getStats(signal) {
  return (await request('/api/stats', { signal })).data;
}
