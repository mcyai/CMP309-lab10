// All author calls of the Reading List API.
import { request } from './request.js';

const authorPath = (id) => `/api/authors/${encodeURIComponent(id)}`;

export async function getAuthors(signal) {
  return (await request('/api/authors', { signal })).data;
}

// author: { name, born? }
export async function createAuthor(author) {
  return (await request('/api/authors', { method: 'POST', body: author })).data;
}

// The server answers 409 when the author still has books.
export async function deleteAuthor(id) {
  await request(authorPath(id), { method: 'DELETE' });
}
