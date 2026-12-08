// The one place that calls fetch. Every API module (auth.js, books.js and authors.js)
// uses this helper; components never call fetch themselves.
import { loadSession } from './session.js';

const BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/+$/, '');

// Called when the API answers 401 to a request that carried a token (the session is
// over). AuthContext registers it and logs the user out.
let unauthorizedHandler = null;

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
}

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
// - adds "Authorization: Bearer <token>" when a session is stored. The token is read from
//   storage on every call, so a reloaded page sends it from its very first request
// - calls the unauthorized handler on a 401 for a request that sent a token
// - checks response.ok and turns the server's { error, details } into an ApiError
// - returns { data, headers }; data is null for 204 No Content (there is no body to parse)
export async function request(path, { method = 'GET', body, signal } = {}) {
  if (!BASE_URL) {
    throw new ApiError('VITE_API_URL is not set. Copy client/.env.example to client/.env.');
  }

  const token = loadSession()?.token;
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const options = { method, signal, headers };
  if (body !== undefined) options.body = JSON.stringify(body);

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
    // A 401 for a request that sent a token means the session ended (expired, tampered or
    // the user is gone). A 401 without a token (a wrong password) is not a session problem.
    // If the stored token changed meanwhile (log out, log in again) this answer is stale.
    if (response.status === 401 && token && loadSession()?.token === token) {
      unauthorizedHandler?.();
    }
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
