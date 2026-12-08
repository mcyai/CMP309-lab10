// Empties the users, authors and books collections and inserts sample data: two normal
// users, one administrator, shared authors and books split between the two users.
// The password of all three accounts comes from SEED_PASSWORD (see .env.example).
// Safe to run repeatedly. Run it with: npm run seed
import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';
import User from './models/User.js';
import { checkNewPassword, hashPassword } from './passwords.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

const AUTHORS = [
  { name: 'J.R.R. Tolkien', born: 1892 },
  { name: 'George Orwell', born: 1903 },
  { name: 'Stephen Hawking', born: 1942 },
  { name: 'Yuval Noah Harari', born: 1976 },
  { name: 'Frank Herbert', born: 1920 },
  { name: 'Tara Westover', born: 1986 },
];

const USERS = [
  { email: 'ada@example.com', role: 'user' },
  { email: 'grace@example.com', role: 'user' },
  { email: 'admin@example.com', role: 'admin' },
];

// "author" is the author's name and "owner" the owner's e-mail here; both are replaced by ids
// below. Two books share a title and an author but have different owners on purpose: the
// unique rule is per owner.
const BOOKS = [
  { owner: 'ada@example.com', title: 'The Hobbit', author: 'J.R.R. Tolkien', year: 1937, genre: 'fantasy', read: true, rating: 5, tags: ['classic', 'adventure'] },
  { owner: 'ada@example.com', title: 'The Fellowship of the Ring', author: 'J.R.R. Tolkien', year: 1954, genre: 'fantasy', read: false, tags: ['classic'] },
  { owner: 'ada@example.com', title: '1984', author: 'George Orwell', year: 1949, genre: 'fiction', read: true, rating: 4, tags: ['dystopia', 'classic'] },
  { owner: 'ada@example.com', title: 'A Brief History of Time', author: 'Stephen Hawking', year: 1988, genre: 'science', read: false, tags: ['physics'] },
  { owner: 'grace@example.com', title: '1984', author: 'George Orwell', year: 1949, genre: 'fiction', read: false },
  { owner: 'grace@example.com', title: 'Animal Farm', author: 'George Orwell', year: 1945, genre: 'fiction', read: true, rating: 4 },
  { owner: 'grace@example.com', title: 'Sapiens', author: 'Yuval Noah Harari', year: 2011, genre: 'history', read: true, rating: 3 },
  { owner: 'grace@example.com', title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'fiction', read: false, tags: ['space', 'classic'] },
  { owner: 'grace@example.com', title: 'Educated', author: 'Tara Westover', year: 2018, genre: 'non-fiction', read: false },
];

const seedPassword = process.env.SEED_PASSWORD;
const passwordError = checkNewPassword(seedPassword);
if (passwordError) {
  console.error(`Set SEED_PASSWORD in server/.env first (${passwordError.replace('"password"', 'it')}).`);
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });

  await Promise.all([Book.deleteMany({}), Author.deleteMany({}), User.deleteMany({})]);
  // Rebuild the indexes in case the collections were dropped by hand (and drop old ones).
  await Promise.all([Book.syncIndexes(), Author.init(), User.init()]);

  // Only hashes are stored. The three accounts share one password, hashed separately.
  const users = await User.insertMany(
    await Promise.all(
      USERS.map(async (user) => ({ ...user, passwordHash: await hashPassword(seedPassword) })),
    ),
  );
  const idByEmail = Object.fromEntries(users.map((user) => [user.email, user._id]));

  const authors = await Author.insertMany(AUTHORS);
  const idByName = Object.fromEntries(authors.map((author) => [author.name, author._id]));

  await Book.insertMany(
    BOOKS.map((book) => ({ ...book, author: idByName[book.author], owner: idByEmail[book.owner] })),
  );

  console.log(`Seeded ${users.length} users, ${authors.length} authors and ${BOOKS.length} books.`);
  console.log(`Accounts: ${USERS.map((user) => `${user.email} (${user.role})`).join(', ')}`);
} catch (err) {
  console.error(`Seeding failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
