import { GENRES, SORT_FIELDS } from '../constants.js';

// Search, filter and sort controls. Every change is sent to the server as
// query parameters by App; nothing is filtered or sorted in the browser.
function Filters({ filters, authors, onChange, onReset }) {
  // Build a new filters object instead of changing the old one.
  const update = (field) => (event) => onChange({ ...filters, [field]: event.target.value });

  return (
    <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
      <label className="field field-wide">
        <span>Search</span>
        <input
          type="search"
          placeholder="Title"
          value={filters.q}
          onChange={update('q')}
        />
      </label>

      <label className="field">
        <span>Genre</span>
        <select value={filters.genre} onChange={update('genre')}>
          <option value="">All genres</option>
          {GENRES.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Author</span>
        <select value={filters.author} onChange={update('author')}>
          <option value="">All authors</option>
          {authors.map((author) => (
            <option key={author.id} value={author.id}>
              {author.name}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Tag</span>
        <input type="search" placeholder="e.g. classic" value={filters.tag} onChange={update('tag')} />
      </label>

      <label className="field">
        <span>Status</span>
        <select value={filters.read} onChange={update('read')}>
          <option value="">All</option>
          <option value="true">Read</option>
          <option value="false">Unread</option>
        </select>
      </label>

      <label className="field">
        <span>Sort by</span>
        <select value={filters.sort} onChange={update('sort')}>
          <option value="">Default (oldest first)</option>
          {SORT_FIELDS.map((field) => (
            <option key={field} value={field}>
              {field}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Direction</span>
        <select value={filters.order} onChange={update('order')}>
          <option value="asc">Ascending</option>
          <option value="desc">Descending</option>
        </select>
      </label>

      <button type="button" className="button-secondary" onClick={onReset}>
        Reset
      </button>
    </form>
  );
}

export default Filters;
