import { useEffect, useState } from 'react';
import { getBooks } from './api/books.js';
import BookList from './components/BookList.jsx';

function App() {
  const [books, setBooks] = useState([]);
  const [status, setStatus] = useState('loading'); // 'loading' | 'error' | 'ready'
  const [error, setError] = useState('');

  useEffect(() => {
    // Cancel this request if the effect runs again (or the component unmounts),
    // so an old response can never overwrite a newer one.
    const controller = new AbortController();

    setStatus('loading');
    getBooks({}, controller.signal)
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
  }, []);

  return (
    <main className="app">
      <h1>Reading List</h1>
      <BookList books={books} status={status} error={error} />
    </main>
  );
}

export default App;
