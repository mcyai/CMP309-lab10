// Values the server accepts (see server/validate.js).
export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

export const SORT_FIELDS = ['title', 'author', 'year', 'rating'];

export const INITIAL_FILTERS = {
  q: '',
  genre: '',
  read: '',
  sort: '',
  order: 'asc',
};
