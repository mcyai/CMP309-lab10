import mongoose from 'mongoose';
import { jsonOptions } from './toJSON.js';

export const ROLES = ['user', 'admin'];

// A plausible address: something@something.tld without spaces. Real validation is
// "can we send mail to it", which only a confirmation e-mail could prove.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      trim: true,
      lowercase: true,
      required: [true, '"email" is required'],
      maxLength: [254, '"email" must be at most 254 characters long'],
      match: [EMAIL_PATTERN, '"email" must be a valid e-mail address'],
      cast: '"email" must be a string',
    },
    // Only the bcrypt hash is stored, never the password. select:false keeps it out of
    // every query unless a route asks for it explicitly with .select('+passwordHash').
    passwordHash: {
      type: String,
      required: [true, 'passwordHash is required'],
      select: false,
    },
    role: {
      type: String,
      enum: { values: ROLES, message: '"role" must be one of: ' + ROLES.join(', ') },
      default: 'user',
    },
  },
  { timestamps: true, toJSON: jsonOptions },
);

// The duplicate-email rule belongs to the database: two simultaneous registrations
// cannot both pass a "find, then insert" check, but only one can win this index.
userSchema.index({ email: 1 }, { unique: true });

export default mongoose.model('User', userSchema);
