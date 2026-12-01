// All communication with the Reading List API lives in this module.
// Components call these functions; they never build URLs or call fetch themselves.

const BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

// Shared helper for every request.
// - sets Content-Type only when there is a body
// - checks response.ok and turns the server's { error } into an Error
// - returns null for 204 No Content (there is no body to parse)
async function request(path, { method = 'GET', body, signal } = {}) {
  if (!BASE_URL) {
    throw new Error('VITE_API_URL is not set. Copy client/.env.example to client/.env.');
  }

  const options = { method, signal };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, options);
  } catch (err) {
    // Let the caller recognise a cancelled request.
    if (err.name === 'AbortError') throw err;
    throw new Error(`Could not reach the server at ${BASE_URL}. Is it running?`);
  }

  if (response.status === 204) {
    return null;
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error ?? `Request failed with status ${response.status}`);
  }

  return data;
}

// Builds a query string safely: values are encoded by URLSearchParams and
// empty values are left out.
function toQueryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

const bookPath = (id) => `/api/books/${encodeURIComponent(id)}`;

// params: { genre, read, q, sort, order, limit, page }
export function getBooks(params = {}, signal) {
  return request(`/api/books${toQueryString(params)}`, { signal });
}

export function getBook(id, signal) {
  return request(bookPath(id), { signal });
}

export function createBook(book) {
  return request('/api/books', { method: 'POST', body: book });
}

// PUT: replaces the whole book.
export function replaceBook(id, book) {
  return request(bookPath(id), { method: 'PUT', body: book });
}

// PATCH: changes only the given fields.
export function updateBook(id, changes) {
  return request(bookPath(id), { method: 'PATCH', body: changes });
}

export function deleteBook(id) {
  return request(bookPath(id), { method: 'DELETE' });
}

export function getStats(signal) {
  return request('/api/stats', { signal });
}
