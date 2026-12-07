import { useState } from 'react';
import ErrorMessage from './ErrorMessage.jsx';

// One book with its actions. onPatch and onDelete return promises; the item
// shows nothing new until the server has confirmed, and shows the server's
// error message if the request fails.
function BookItem({ book, onEdit, onPatch, onDelete }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function run(action) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  // Marking a book unread also clears its rating (a rating needs read = true).
  const toggleRead = () =>
    run(() => onPatch(book.id, book.read ? { read: false, rating: null } : { read: true }));

  const changeRating = (event) => {
    const value = event.target.value;
    run(() => onPatch(book.id, { rating: value === '' ? null : Number(value) }));
  };

  const remove = () => {
    if (!window.confirm(`Delete “${book.title}”?`)) return;
    run(() => onDelete(book.id));
  };

  return (
    <li className="book">
      <div className="book-main">
        <h3 className="book-title">{book.title}</h3>
        <p className="book-meta">
          {book.author.name} · {book.year} · <span className="tag">{book.genre}</span>
        </p>
        {book.tags.length > 0 && (
          <p className="book-tags">
            {book.tags.map((tag) => (
              <span key={tag} className="tag tag-label">
                #{tag}
              </span>
            ))}
          </p>
        )}
        <ErrorMessage error={error} className="item-error" />
      </div>

      <div className="book-status">
        <label className="read-toggle">
          <input type="checkbox" checked={book.read} onChange={toggleRead} disabled={busy} />
          <span className={book.read ? 'badge badge-read' : 'badge'}>
            {book.read ? 'Read' : 'Unread'}
          </span>
        </label>

        <label className="rating">
          <span className="visually-hidden">Rating for {book.title}</span>
          <select
            value={book.rating === null ? '' : String(book.rating)}
            onChange={changeRating}
            disabled={busy || !book.read}
            title={book.read ? 'Set a rating' : 'Mark the book as read to rate it'}
          >
            <option value="">No rating</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {'★'.repeat(n)}
              </option>
            ))}
          </select>
        </label>

        <div className="book-actions">
          <button type="button" className="button-secondary" onClick={() => onEdit(book)} disabled={busy}>
            Edit
          </button>
          <button type="button" className="button-danger" onClick={remove} disabled={busy}>
            Delete
          </button>
        </div>
      </div>
    </li>
  );
}

export default BookItem;
