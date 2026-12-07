import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

const currentYear = () => new Date().getFullYear();

const authorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      required: [true, '"name" is required'],
      minLength: [1, '"name" must be 1 to 100 characters long after trimming'],
      maxLength: [100, '"name" must be 1 to 100 characters long after trimming'],
      cast: '"name" must be a string',
    },
    born: {
      type: Number,
      cast: '"born" must be a whole number',
      validate: {
        validator: (value) =>
          value === null || value === undefined || (Number.isInteger(value) && value >= 1000 && value <= currentYear()),
        message: () => `"born" must be an integer between 1000 and ${currentYear()}`,
      },
    },
  },
  { timestamps: true, toJSON: jsonOptions },
);

// No two authors may have the same name (compared case-insensitively).
authorSchema.index({ name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

export default mongoose.model('Author', authorSchema);
