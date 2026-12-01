import { useEffect, useState } from 'react';
import { createBook, getBooks, replaceBook } from './api/books.js';
import BookForm from './components/BookForm.jsx';
import BookList from './components/BookList.jsx';
import Filters from './components/Filters.jsx';
import { INITIAL_FILTERS } from './constants.js';

function App() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'ready'
  const [error, setError] = useState('');
  const [editingBook, setEditingBook] = useState(null);
  // Increased after every successful change so the list is requested again.
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Cancel this request if the effect runs again (or the component unmounts),
    // so an old response can never overwrite a newer one.
    const controller = new AbortController();

    setStatus('loading');
    // Every filter change asks the server for a new list (query parameters).
    getBooks(filters, controller.signal)
      .then((data) => {
        setBooks(data);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return; // a newer request replaced this one
        setError(err.message);
        setStatus('error');
      });

    return () => controller.abort();
  }, [filters, reloadKey]);

  // Called only after the server has confirmed a change.
  const refresh = () => setReloadKey((key) => key + 1);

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

  return (
    <main className="app">
      <h1>Reading List</h1>

      {editingBook ? (
        <BookForm
          key={editingBook.id}
          book={editingBook}
          onSubmit={handleReplace}
          onCancel={() => setEditingBook(null)}
        />
      ) : (
        <BookForm key="new" book={null} onSubmit={handleCreate} />
      )}

      <Filters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />
      <BookList books={books} status={status} error={error} onEdit={setEditingBook} />
    </main>
  );
}

export default App;
