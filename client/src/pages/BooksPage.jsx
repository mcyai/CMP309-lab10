import { useEffect, useState } from 'react';
import { createAuthor, deleteAuthor, getAuthors, updateAuthor } from '../api/authors.js';
import { createBook, deleteBook, getBooks, replaceBook, updateBook } from '../api/books.js';
import AuthorsPanel from '../components/AuthorsPanel.jsx';
import BookForm from '../components/BookForm.jsx';
import BookList from '../components/BookList.jsx';
import Filters from '../components/Filters.jsx';
import Pagination from '../components/Pagination.jsx';
import StatsPanel from '../components/StatsPanel.jsx';
import { useAuth } from '../AuthContext.jsx';
import { INITIAL_FILTERS, PAGE_SIZE } from '../constants.js';

// The page of a logged-in user: their own books, the shared authors and their statistics.
function BooksPage() {
  const { user, logout } = useAuth();
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [page, setPage] = useState(1);
  const [books, setBooks] = useState([]);
  const [total, setTotal] = useState(0); // matching books, from the X-Total-Count header
  const [authors, setAuthors] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'ready'
  const [error, setError] = useState('');
  const [editingBook, setEditingBook] = useState(null);
  // Increased after every successful change so the list is requested again.
  const [reloadKey, setReloadKey] = useState(0);
  const [authorsKey, setAuthorsKey] = useState(0);

  useEffect(() => {
    // Cancel this request if the effect runs again (or the component unmounts),
    // so an old response can never overwrite a newer one.
    const controller = new AbortController();

    setStatus('loading');
    // Every filter or page change asks the server for a new list (query parameters).
    getBooks({ ...filters, page, limit: PAGE_SIZE }, controller.signal)
      .then(({ books: data, total: count }) => {
        const lastPage = Math.max(1, Math.ceil(count / PAGE_SIZE));
        if (data.length === 0 && page > lastPage) {
          // The page no longer exists (its last book was deleted): go back.
          setPage(lastPage);
          return;
        }
        setBooks(data);
        setTotal(count);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setError(err.message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [filters, page, reloadKey]);

  useEffect(() => {
    const controller = new AbortController();

    getAuthors(controller.signal)
      .then(setAuthors)
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [authorsKey]);

  // Called only after the server has confirmed a change.
  const refresh = () => setReloadKey((key) => key + 1);

  // A new filter always starts again at the first page.
  function changeFilters(next) {
    setFilters(next);
    setPage(1);
  }

  async function handleCreate(body) {
    await createBook(body);
    refresh();
  }

  async function handleReplace(body) {
    const saved = await replaceBook(editingBook.id, body);
    // Update the list with a new array, using the book the server sent back.
    setBooks((current) => current.map((book) => (book.id === saved.id ? saved : book)));
    setEditingBook(null);
    refresh();
  }

  // PATCH: only the changed fields (read and/or rating).
  async function handlePatch(id, changes) {
    const saved = await updateBook(id, changes);
    setBooks((current) => current.map((book) => (book.id === saved.id ? saved : book)));
    refresh();
  }

  async function handleDelete(id) {
    await deleteBook(id);
    setBooks((current) => current.filter((book) => book.id !== id));
    if (editingBook?.id === id) setEditingBook(null);
    // Do not stay on an empty page after deleting its last book.
    if (books.length === 1 && page > 1) setPage(page - 1);
    refresh();
  }

  async function handleCreateAuthor(body) {
    await createAuthor(body);
    setAuthorsKey((key) => key + 1);
  }

  async function handleUpdateAuthor(id, changes) {
    await updateAuthor(id, changes); // 400, 403 and 409 are shown by AuthorsPanel
    setAuthorsKey((key) => key + 1);
  }

  async function handleDeleteAuthor(id) {
    await deleteAuthor(id); // a 409 (the author still has books) is shown by AuthorsPanel
    if (filters.author === id) changeFilters({ ...filters, author: '' });
    setAuthorsKey((key) => key + 1);
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>Reading List</h1>
        <div className="session">
          <span>
            {user.email} <span className="role-badge">{user.role}</span>
          </span>
          <button type="button" className="button-secondary" onClick={() => logout()}>
            Log out
          </button>
        </div>
      </header>

      <StatsPanel reloadKey={reloadKey} />

      <AuthorsPanel
        authors={authors}
        isAdmin={user.role === 'admin'}
        onCreate={handleCreateAuthor}
        onUpdate={handleUpdateAuthor}
        onDelete={handleDeleteAuthor}
      />

      {editingBook ? (
        <BookForm
          key={editingBook.id}
          book={editingBook}
          authors={authors}
          onSubmit={handleReplace}
          onCancel={() => setEditingBook(null)}
        />
      ) : (
        <BookForm key="new" book={null} authors={authors} onSubmit={handleCreate} />
      )}

      <Filters
        filters={filters}
        authors={authors}
        onChange={changeFilters}
        onReset={() => changeFilters(INITIAL_FILTERS)}
      />
      <BookList
        books={books}
        status={status}
        error={error}
        onEdit={setEditingBook}
        onPatch={handlePatch}
        onDelete={handleDelete}
      />
      <Pagination page={page} total={total} pageSize={PAGE_SIZE} onPageChange={setPage} />
    </main>
  );
}

export default BooksPage;
