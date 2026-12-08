import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';

// Cost factor 12 means 2^12 rounds of hashing: slow enough to hurt someone who steals the
// hashes and tries billions of guesses, fast enough (a fraction of a second) for a login.
export const BCRYPT_COST = 12;

export const MIN_PASSWORD_LENGTH = 8;
// bcrypt reads only the first 72 BYTES of its input and silently ignores the rest. Longer
// passwords are rejected instead, so two different passwords can never log in as one.
// Bytes, not characters: "é" is one character but two bytes in UTF-8.
export const MAX_PASSWORD_BYTES = 72;

// Returns an error message when the value is not an acceptable new password, else null.
export function checkNewPassword(value) {
  if (typeof value !== 'string') return '"password" must be a string';
  if (value.length < MIN_PASSWORD_LENGTH) {
    return `"password" must be at least ${MIN_PASSWORD_LENGTH} characters long`;
  }
  if (Buffer.byteLength(value, 'utf8') > MAX_PASSWORD_BYTES) {
    return `"password" must be at most ${MAX_PASSWORD_BYTES} bytes long`;
  }
  return null;
}

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);

export const verifyPassword = (password, hash) => bcrypt.compare(password, hash);

// A real hash (same cost) of a random password nobody knows. When a login names an unknown
// e-mail, the route compares against this one anyway, so "unknown e-mail" takes as long as
// "wrong password" and the response time does not reveal which e-mails are registered.
export const DUMMY_HASH = await hashPassword(randomBytes(24).toString('base64'));
