// The one place that calls fetch. Both API modules (books.js and authors.js)
// use this helper; components never call fetch themselves.

const BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

// An error answered by the server. "details" holds the messages of a 400
// validation response, one per failing field (an empty array otherwise).
export class ApiError extends Error {
  constructor(message, details = [], status = 0) {
    super(message);
    this.name = 'ApiError';
    this.details = details;
    this.status = status;
  }
}

// - sets Content-Type only when there is a body
// - checks response.ok and turns the server's { error, details } into an ApiError
// - returns { data, headers }; data is null for 204 No Content (there is no body to parse)
export async function request(path, { method = 'GET', body, signal } = {}) {
  if (!BASE_URL) {
    throw new ApiError('VITE_API_URL is not set. Copy client/.env.example to client/.env.');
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
    throw new ApiError(`Could not reach the server at ${BASE_URL}. Is it running?`);
  }

  if (response.status === 204) {
    return { data: null, headers: response.headers };
  }

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      data?.error ?? `Request failed with status ${response.status}`,
      Array.isArray(data?.details) ? data.details : [],
      response.status,
    );
  }

  return { data, headers: response.headers };
}

// Builds a query string safely: values are encoded by URLSearchParams and
// empty values are left out.
export function toQueryString(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.append(key, String(value));
    }
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}
