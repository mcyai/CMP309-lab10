// Hand-written validation (no schema libraries).
// Every validator returns either { value } on success or { error } with a
// message a developer can act on. Inputs are never modified.

export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];
export const BOOK_FIELDS = ['title', 'author', 'year', 'genre', 'read', 'rating'];

const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// A route id must be a positive integer written only with digits ("7", not "7.0" or "07abc").
export function parseId(raw) {
  if (typeof raw !== 'string' || !/^[1-9]\d*$/.test(raw)) {
    return { error: `Invalid id "${raw}": the id must be a positive integer` };
  }
  return { value: Number(raw) };
}

function checkText(name, value) {
  if (typeof value !== 'string') {
    return `"${name}" is required and must be a string`;
  }
  const trimmed = value.trim();
  if (trimmed.length < 1 || trimmed.length > 100) {
    return `"${name}" must be 1 to 100 characters long after trimming`;
  }
  return null;
}

// Validates a complete book. Unknown fields and any "id" are ignored.
// "read" defaults to false and "rating" defaults to null.
export function validateBook(input) {
  if (!isPlainObject(input)) {
    return { error: 'The request body must be a JSON object' };
  }

  const titleError = checkText('title', input.title);
  if (titleError) return { error: titleError };

  const authorError = checkText('author', input.author);
  if (authorError) return { error: authorError };

  const currentYear = new Date().getFullYear();
  if (!Number.isInteger(input.year) || input.year < 1000 || input.year > currentYear) {
    return { error: `"year" must be an integer between 1000 and ${currentYear}` };
  }

  if (!GENRES.includes(input.genre)) {
    return { error: `"genre" must be one of: ${GENRES.join(', ')}` };
  }

  const read = input.read ?? false;
  if (typeof read !== 'boolean') {
    return { error: '"read" must be true or false' };
  }

  const rating = input.rating ?? null;
  if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
    return { error: '"rating" must be an integer from 1 to 5, or null' };
  }
  if (rating !== null && !read) {
    return { error: '"rating" is only allowed when "read" is true' };
  }

  return {
    value: {
      title: input.title.trim(),
      author: input.author.trim(),
      year: input.year,
      genre: input.genre,
      read,
      rating,
    },
  };
}

const QUERY_PARAMS = ['genre', 'read', 'q', 'sort', 'order', 'limit', 'page'];
const SORT_FIELDS = ['title', 'author', 'year', 'rating'];

// Validates the query options of GET /api/books and returns them with defaults.
// Unknown parameters, repeated parameters and invalid values are all errors.
export function validateListQuery(query) {
  for (const [key, value] of Object.entries(query)) {
    if (!QUERY_PARAMS.includes(key)) {
      return { error: `Unknown query parameter "${key}". Allowed: ${QUERY_PARAMS.join(', ')}` };
    }
    if (typeof value !== 'string') {
      return { error: `Query parameter "${key}" must be given only once` };
    }
  }

  const { genre, read, q, sort, order = 'asc', limit = '50', page = '1' } = query;

  if (genre !== undefined && !GENRES.includes(genre)) {
    return { error: `"genre" must be one of: ${GENRES.join(', ')}` };
  }
  if (read !== undefined && read !== 'true' && read !== 'false') {
    return { error: '"read" must be true or false' };
  }
  if (sort !== undefined && !SORT_FIELDS.includes(sort)) {
    return { error: `"sort" must be one of: ${SORT_FIELDS.join(', ')}` };
  }
  if (order !== 'asc' && order !== 'desc') {
    return { error: '"order" must be asc or desc' };
  }
  if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 50) {
    return { error: '"limit" must be an integer from 1 to 50' };
  }
  if (!/^[1-9]\d*$/.test(page)) {
    return { error: '"page" must be a positive integer' };
  }

  return {
    value: {
      genre,
      read: read === undefined ? undefined : read === 'true',
      q: q?.trim() ? q.trim().toLowerCase() : undefined,
      sort,
      order,
      limit: Number(limit),
      page: Number(page),
    },
  };
}

// For PATCH: copies only the known book fields that were sent onto the existing
// book (as a new object). The caller must validate the merged result.
export function mergeChanges(existing, changes) {
  if (!isPlainObject(changes)) {
    return { error: 'The request body must be a JSON object' };
  }
  const known = Object.fromEntries(
    Object.entries(changes).filter(([key]) => BOOK_FIELDS.includes(key)),
  );
  return { value: { ...existing, ...known } };
}
