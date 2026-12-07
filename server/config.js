// Authentication settings read from the environment (loaded with node --env-file=.env).
// Importing this module checks them, so a server with a missing or weak secret never
// reaches app.listen().

const MIN_SECRET_LENGTH = 32;

const secret = process.env.JWT_SECRET;
if (typeof secret !== 'string' || secret.length < MIN_SECRET_LENGTH) {
  console.error(
    `JWT_SECRET is missing or shorter than ${MIN_SECRET_LENGTH} characters. ` +
      'Set a long random value in server/.env (see server/.env.example).',
  );
  process.exit(1);
}

// jsonwebtoken reads a number as seconds but the string "3600" as milliseconds, so a value
// made only of digits is converted to a number. "1h", "30m" and so on are passed through.
const rawExpiry = process.env.JWT_EXPIRES_IN?.trim() || '1h';
const expiresIn = /^\d+$/.test(rawExpiry) ? Number(rawExpiry) : rawExpiry;

export const JWT_SECRET = secret;
export const JWT_EXPIRES_IN = expiresIn;
