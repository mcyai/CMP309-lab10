import { useEffect, useState } from 'react';
import { getStats } from '../api/books.js';

// Statistics from GET /api/stats. reloadKey changes after every successful
// change in the app, which makes this panel ask the server again.
function StatsPanel({ reloadKey }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    getStats(controller.signal)
      .then((data) => {
        setStats(data);
        setError('');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        setError(err.message);
      });

    return () => controller.abort();
  }, [reloadKey]);

  if (error) {
    return (
      <section className="panel stats">
        <p className="state-error" role="alert">
          Could not load the statistics: {error}
        </p>
      </section>
    );
  }

  if (!stats) {
    return (
      <section className="panel stats">
        <p>Loading statistics…</p>
      </section>
    );
  }

  const genres = Object.entries(stats.byGenre);

  return (
    <section className="panel stats" aria-label="Statistics">
      <dl className="stat-grid">
        <div className="stat">
          <dt>Total</dt>
          <dd>{stats.total}</dd>
        </div>
        <div className="stat">
          <dt>Read</dt>
          <dd>{stats.read}</dd>
        </div>
        <div className="stat">
          <dt>Unread</dt>
          <dd>{stats.unread}</dd>
        </div>
        <div className="stat">
          <dt>Average rating</dt>
          <dd>{stats.averageRating === null ? '–' : `${stats.averageRating} / 5`}</dd>
        </div>
      </dl>
      {genres.length > 0 && (
        <ul className="genre-counts">
          {genres.map(([genre, count]) => (
            <li key={genre}>
              <span className="tag">{genre}</span> {count}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default StatsPanel;
