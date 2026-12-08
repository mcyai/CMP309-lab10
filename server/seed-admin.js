// Creates (or replaces) a single administrator account. This is the only way to get an
// admin: registration through the API always creates a normal user.
// Reads ADMIN_EMAIL and ADMIN_PASSWORD from server/.env. Run it with: npm run seed-admin
import mongoose from 'mongoose';
import User from './models/User.js';
import { checkNewPassword, hashPassword } from './passwords.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error('Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env first (see .env.example).');
  process.exit(1);
}
const passwordError = checkNewPassword(ADMIN_PASSWORD);
if (passwordError) {
  console.error(`ADMIN_PASSWORD is not acceptable: ${passwordError.replace('"password" ', '')}.`);
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });
  await User.init();

  // Upsert on the (lower-cased, trimmed) e-mail: a second run replaces the password and
  // makes sure the role is admin instead of failing on the unique index. runValidators makes
  // the update go through the e-mail rules of the schema.
  const email = ADMIN_EMAIL.trim().toLowerCase();
  const admin = await User.findOneAndUpdate(
    { email },
    { $set: { email, passwordHash: await hashPassword(ADMIN_PASSWORD), role: 'admin' } },
    { upsert: true, returnDocument: 'after', runValidators: true, setDefaultsOnInsert: true },
  );

  console.log(`Administrator ready: ${admin.email} (id ${admin.id})`);
} catch (err) {
  console.error(`Creating the administrator failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
