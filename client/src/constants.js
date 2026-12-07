// Values the server accepts (see server/models/Book.js and the query options in server/server.js).
export const GENRES = ['fiction', 'non-fiction', 'science', 'history', 'fantasy', 'other'];

export const SORT_FIELDS = ['title', 'year', 'rating', 'createdAt'];

export const PAGE_SIZE = 10;

export const INITIAL_FILTERS = {
  q: '',
  genre: '',
  read: '',
  author: '',
  tag: '',
  sort: '',
  order: 'asc',
};
