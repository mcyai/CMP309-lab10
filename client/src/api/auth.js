// All account calls of the Reading List API. Like the other API modules it goes through
// request(), so components never call fetch themselves.
import { request } from './request.js';

// Creates a normal user account. Resolves with the new user (the server never sends a hash).
// Rejects with an ApiError: 400 (invalid e-mail or password) or 409 (e-mail already used).
export async function register(email, password) {
  return (await request('/api/auth/register', { method: 'POST', body: { email, password } })).data;
}

// Resolves with { token, user }. Rejects with an ApiError: 400 or 401 (wrong e-mail or password).
export async function login(email, password) {
  return (await request('/api/auth/login', { method: 'POST', body: { email, password } })).data;
}

// The user the stored token belongs to. Used to check that a restored session is still valid.
export async function getMe(signal) {
  return (await request('/api/me', { signal })).data;
}
