import BookItem from './BookItem.jsx';

// Shows the loading, error and empty states, or the list of books.
function BookList({ books, status, error }) {
  if (status === 'loading') {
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

  return (
    <ul className="book-list">
      {books.map((book) => (
        <BookItem key={book.id} book={book} />
      ))}
    </ul>
  );
}

export default BookList;
