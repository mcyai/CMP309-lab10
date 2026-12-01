function BookItem({ book, onEdit }) {
  return (
    <li className="book">
      <div className="book-main">
        <h3 className="book-title">{book.title}</h3>
        <p className="book-meta">
          {book.author} · {book.year} · <span className="tag">{book.genre}</span>
        </p>
      </div>
      <div className="book-status">
        <span className={book.read ? 'badge badge-read' : 'badge'}>
          {book.read ? 'Read' : 'Unread'}
        </span>
        <span className="rating">
          {book.rating === null ? 'No rating' : `${'★'.repeat(book.rating)}${'☆'.repeat(5 - book.rating)}`}
        </span>
        <div className="book-actions">
          <button type="button" className="button-secondary" onClick={() => onEdit(book)}>
            Edit
          </button>
        </div>
      </div>
    </li>
  );
}

export default BookItem;
