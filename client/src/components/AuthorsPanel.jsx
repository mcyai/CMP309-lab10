import { useState } from 'react';
import ErrorMessage from './ErrorMessage.jsx';

const EMPTY_FORM = { name: '', born: '' };

// Lists the authors, adds a new one and (for administrators) edits or deletes one. onCreate,
// onUpdate and onDelete return promises; the list changes only after the server has
// confirmed, and a failure shows the server's message: the 409 for a duplicate name or an
// author who still has books, or the 403 if a request is sent without the right role.
// isAdmin only decides which buttons are shown. The server enforces the rule: hiding a
// button protects nothing by itself.
function AuthorsPanel({ authors, isAdmin, onCreate, onUpdate, onDelete }) {
  const [values, setValues] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [deleteError, setDeleteError] = useState(null);
  const [editingId, setEditingId] = useState('');
  const [editValues, setEditValues] = useState(EMPTY_FORM);

  const setField = (field, value) => setValues((current) => ({ ...current, [field]: value }));

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await onCreate({
        name: values.name,
        ...(values.born.trim() === '' ? {} : { born: Number(values.born) }),
      });
      setValues(EMPTY_FORM);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(author) {
    setEditingId(author.id);
    setEditValues({ name: author.name, born: author.born ? String(author.born) : '' });
    setDeleteError(null);
  }

  async function handleSave(event) {
    event.preventDefault();
    setBusyId(editingId);
    setDeleteError(null);
    try {
      await onUpdate(editingId, {
        name: editValues.name,
        ...(editValues.born.trim() === '' ? {} : { born: Number(editValues.born) }),
      });
      setEditingId('');
    } catch (err) {
      setDeleteError(err); // the form stays open so the value can be corrected
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(author) {
    if (!window.confirm(`Delete the author “${author.name}”?`)) return;
    setBusyId(author.id);
    setDeleteError(null);
    try {
      await onDelete(author.id);
    } catch (err) {
      setDeleteError(err);
    } finally {
      setBusyId('');
    }
  }

  return (
    <section className="panel authors">
      <h2>Authors</h2>

      <form className="author-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>Name</span>
          <input value={values.name} onChange={(e) => setField('name', e.target.value)} required />
        </label>
        <label className="field">
          <span>Born (optional)</span>
          <input
            type="number"
            value={values.born}
            onChange={(e) => setField('born', e.target.value)}
          />
        </label>
        <button type="submit" className="button-primary" disabled={submitting}>
          {submitting ? 'Saving…' : 'Add author'}
        </button>
      </form>
      <ErrorMessage error={error} />

      {authors.length === 0 ? (
        <p className="state-inline">No authors yet.</p>
      ) : (
        <ul className="author-list">
          {authors.map((author) => (
            <li key={author.id}>
              {editingId === author.id ? (
                <form className="author-edit" onSubmit={handleSave}>
                  <input
                    aria-label="Name"
                    value={editValues.name}
                    onChange={(e) => setEditValues((c) => ({ ...c, name: e.target.value }))}
                    required
                  />
                  <input
                    aria-label="Born"
                    type="number"
                    value={editValues.born}
                    onChange={(e) => setEditValues((c) => ({ ...c, born: e.target.value }))}
                  />
                  <button type="submit" className="button-primary" disabled={busyId === author.id}>
                    Save
                  </button>
                  <button
                    type="button"
                    className="button-secondary"
                    onClick={() => setEditingId('')}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <span>
                    {author.name}
                    {author.born ? ` (${author.born})` : ''}
                  </span>
                  {isAdmin && (
                    <span className="author-actions">
                      <button
                        type="button"
                        className="button-secondary"
                        onClick={() => startEdit(author)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="button-danger"
                        onClick={() => handleDelete(author)}
                        disabled={busyId === author.id}
                      >
                        Delete
                      </button>
                    </span>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <ErrorMessage error={deleteError} className="item-error" />
    </section>
  );
}

export default AuthorsPanel;
