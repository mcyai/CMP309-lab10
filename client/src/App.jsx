import { useEffect, useState } from 'react';
import { getBooks } from './api/books.js';
import BookList from './components/BookList.jsx';
import Filters from './components/Filters.jsx';
import { INITIAL_FILTERS } from './constants.js';

function App() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'ready'
  const [error, setError] = useState('');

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
  }, [filters]);

  return (
    <main className="app">
      <h1>Reading List</h1>
      <Filters
        filters={filters}
        onChange={setFilters}
        onReset={() => setFilters(INITIAL_FILTERS)}
      />
      <BookList books={books} status={status} error={error} />
    </main>
  );
}

export default App;
