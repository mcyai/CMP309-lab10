import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

const currentYear = () => new Date().getFullYear();

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      trim: true,
      required: [true, '"title" is required'],
      minLength: [1, '"title" must be 1 to 100 characters long after trimming'],
      maxLength: [100, '"title" must be 1 to 100 characters long after trimming'],
      cast: '"title" must be a string',
    },
    // Referenced (not embedded): authors are shared by many books and have their own resource.
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Author',
      required: [true, '"author" is required'],
      cast: '"author" must be a valid author id',
    },
    // The user who owns the book. The server sets it from the authenticated user; a value
    // sent by a client is never used.
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, '"owner" is required'],
      cast: '"owner" must be a valid user id',
    },
    year: {
      type: Number,
      required: [true, '"year" is required'],
      cast: '"year" must be a whole number',
      validate: {
        validator: (value) => Number.isInteger(value) && value >= 1000 && value <= currentYear(),
        message: () => `"year" must be an integer between 1000 and ${currentYear()}`,
      },
    },
    genre: {
      type: String,
      enum: { values: GENRES, message: `"genre" must be one of: ${GENRES.join(', ')}` },
      default: 'other',
      cast: '"genre" must be a string',
    },
    read: {
      type: Boolean,
      default: false,
      cast: '"read" must be true or false',
    },
    rating: {
      type: Number,
      default: null,
      cast: '"rating" must be an integer from 1 to 5, or null',
      validate: [
        {
          validator: (value) => value === null || (Number.isInteger(value) && value >= 1 && value <= 5),
          message: '"rating" must be an integer from 1 to 5, or null',
        },
        {
          // The rating rule: a rating is allowed only for a book that has been read.
          validator: function (value) {
            return value === null || value === undefined || this.read === true;
          },
          message: '"rating" is only allowed when "read" is true',
        },
      ],
    },
    // Embedded (not referenced): tags belong to one book and are always read with it.
    tags: {
      type: [
        {
          type: String,
          trim: true,
          lowercase: true,
          minLength: [1, 'each tag must be 1 to 20 characters long'],
          maxLength: [20, 'each tag must be 1 to 20 characters long'],
          cast: 'each tag must be a string',
        },
      ],
      validate: {
        validator: (value) => value.length <= 5,
        message: 'a book can have at most 5 tags',
      },
    },
  },
  { timestamps: true, toJSON: jsonOptions },
);

// Changing "read" must re-check an existing rating (Mongoose only validates modified paths).
bookSchema.pre('validate', function () {
  if (this.isModified('read')) {
    this.markModified('rating');
  }
});

// One user may own a given title (case-insensitive) by a given author only once, but two
// different users may both have it. Enforced by the database: a duplicate insert fails with
// error code 11000. Owner comes first so it also serves "all books of this user" queries.
bookSchema.index({ owner: 1, title: 1, author: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default mongoose.model('Book', bookSchema);
