import mongoose from 'mongoose';

// A well-formed id is exactly 24 hexadecimal characters.
export const isValidId = (id) => mongoose.isObjectIdOrHexString(id);

// Put in front of every route that has :id. A malformed id is the client's mistake (400),
// and it is answered here, before any handler or database query runs.
export function validateId(req, res, next) {
  const { id } = req.params;
  if (!isValidId(id)) {
    return res
      .status(400)
      .json({ error: `Invalid id "${id}": the id must be a 24-character hexadecimal string` });
  }
  next();
}
