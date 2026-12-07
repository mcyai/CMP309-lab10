// Empties the authors and books collections and inserts sample data.
// Safe to run repeatedly. Run it with: npm run seed
import mongoose from 'mongoose';
import Author from './models/Author.js';
import Book from './models/Book.js';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/readinglist';

const AUTHORS = [
  { name: 'J.R.R. Tolkien', born: 1892 },
  { name: 'George Orwell', born: 1903 },
  { name: 'Stephen Hawking', born: 1942 },
  { name: 'Yuval Noah Harari', born: 1976 },
  { name: 'Frank Herbert', born: 1920 },
  { name: 'Tara Westover', born: 1986 },
];

// "author" is the author's name here; it is replaced by the author's id below.
const BOOKS = [
  { title: 'The Hobbit', author: 'J.R.R. Tolkien', year: 1937, genre: 'fantasy', read: true, rating: 5, tags: ['classic', 'adventure'] },
  { title: 'The Fellowship of the Ring', author: 'J.R.R. Tolkien', year: 1954, genre: 'fantasy', read: false, tags: ['classic'] },
  { title: '1984', author: 'George Orwell', year: 1949, genre: 'fiction', read: true, rating: 4, tags: ['dystopia', 'classic'] },
  { title: 'Animal Farm', author: 'George Orwell', year: 1945, genre: 'fiction', read: true, rating: 4 },
  { title: 'A Brief History of Time', author: 'Stephen Hawking', year: 1988, genre: 'science', read: false, tags: ['physics'] },
  { title: 'Sapiens', author: 'Yuval Noah Harari', year: 2011, genre: 'history', read: true, rating: 4 },
  { title: 'Dune', author: 'Frank Herbert', year: 1965, genre: 'fiction', read: false, tags: ['space', 'classic'] },
  { title: 'Educated', author: 'Tara Westover', year: 2018, genre: 'non-fiction', read: false },
];

try {
  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 3000 });

  await Promise.all([Book.deleteMany({}), Author.deleteMany({})]);
  // Rebuild the indexes in case the collections were dropped by hand.
  await Promise.all([Book.init(), Author.init()]);

  const authors = await Author.insertMany(AUTHORS);
  const idByName = Object.fromEntries(authors.map((author) => [author.name, author._id]));

  await Book.insertMany(BOOKS.map((book) => ({ ...book, author: idByName[book.author] })));

  console.log(`Seeded ${authors.length} authors and ${BOOKS.length} books.`);
} catch (err) {
  console.error(`Seeding failed: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
