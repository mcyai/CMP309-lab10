import BookItem from './BookItem.jsx';

// Shows the loading, error and empty states, or the list of books.
function BookList({ books, status, error, onEdit, onPatch, onDelete }) {
  // First load: nothing to show yet.
  if (status === 'loading' && books.length === 0) {
    return <p className="state">Loading books…</p>;
  }

  if (status === 'error') {
    return (
      <p className="state state-error" role="alert">
        Could not load the books: {error}
      </p>
    );
  }

  if (books.length === 0) {
    return <p className="state">No books found.</p>;
  }

  // Later loads keep the previous list visible (dimmed) until the new one arrives.
  const loading = status === 'loading';

  return (
    <>
      {loading && <p className="state-inline">Loading…</p>}
      <ul className={loading ? 'book-list is-loading' : 'book-list'} aria-busy={loading}>
        {books.map((book) => (
          <BookItem
            key={book.id}
            book={book}
            onEdit={onEdit}
            onPatch={onPatch}
            onDelete={onDelete}
          />
        ))}
      </ul>
    </>
  );
}

export default BookList;
