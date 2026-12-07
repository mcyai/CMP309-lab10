// One toJSON transform shared by every schema: expose _id as a string "id",
// hide the internal _id and __v fields, and never let a password hash leave the server.
export function transformJSON(doc, ret) {
  ret.id = String(ret._id);
  delete ret._id;
  delete ret.__v;
  delete ret.passwordHash;
  return ret;
}

export const jsonOptions = { transform: transformJSON };
