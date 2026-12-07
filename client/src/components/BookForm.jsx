import { useState } from 'react';
import { GENRES } from '../constants.js';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_FORM = { title: '', author: '', year: '', genre: 'fiction', read: false, rating: '', tags: '' };

// Form values are kept as strings (what the inputs give us) and converted
// to the API's types only when the form is submitted.
function toFormValues(book) {
  if (!book) return EMPTY_FORM;
  return {
    title: book.title,
    author: book.author.id,
    year: String(book.year),
    genre: book.genre,
    read: book.read,
    rating: book.rating === null ? '' : String(book.rating),
    tags: book.tags.join(', '),
  };
}

function toBookBody(values) {
  return {
    title: values.title,
    author: values.author,
    year: values.year.trim() === '' ? null : Number(values.year),
    genre: values.genre,
    read: values.read,
    rating: values.read && values.rating !== '' ? Number(values.rating) : null,
    // Comma-separated input: "classic, adventure" -> ["classic", "adventure"]
    tags: values.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter((tag) => tag !== ''),
  };
}

// Used both to add a book (book = null) and to edit one (PUT with the full book).
// onSubmit must return a promise; the server's error message is shown if it fails.
function BookForm({ book, authors, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => toFormValues(book));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const isEdit = book !== null;

  const setField = (field, value) => setValues((current) => ({ ...current, [field]: value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(toBookBody(values));
      if (!isEdit) setValues(EMPTY_FORM);
    } catch (err) {
      setError(err); // the server's message and details, e.g. duplicate or invalid year
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="panel book-form" onSubmit={handleSubmit}>
      <h2>{isEdit ? `Edit “${book.title}”` : 'Add a book'}</h2>

      <div className="form-grid">
        <label className="field">
          <span>Title</span>
          <input value={values.title} onChange={(e) => setField('title', e.target.value)} required />
        </label>

        <label className="field">
          <span>Author</span>
          <select value={values.author} onChange={(e) => setField('author', e.target.value)} required>
            <option value="">Select an author</option>
            {authors.map((author) => (
              <option key={author.id} value={author.id}>
                {author.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Year</span>
          <input
            type="number"
            value={values.year}
            onChange={(e) => setField('year', e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span>Genre</span>
          <select value={values.genre} onChange={(e) => setField('genre', e.target.value)}>
            {GENRES.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>
        </label>

        <label className="field field-check">
          <input
            type="checkbox"
            checked={values.read}
            onChange={(e) => setField('read', e.target.checked)}
          />
          <span>I have read it</span>
        </label>

        <label className="field">
          <span>Rating</span>
          <select
            value={values.read ? values.rating : ''}
            onChange={(e) => setField('rating', e.target.value)}
            disabled={!values.read}
          >
            <option value="">No rating</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Tags (comma-separated, up to 5)</span>
          <input value={values.tags} onChange={(e) => setField('tags', e.target.value)} />
        </label>
      </div>

      <ErrorMessage error={error} />

      <div className="form-actions">
        <button type="submit" className="button-primary" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Add book'}
        </button>
        {isEdit && (
          <button type="button" className="button-secondary" onClick={onCancel} disabled={submitting}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export default BookForm;
