// Previous / next controls. "total" is the number of matching books from the
// X-Total-Count header, so the buttons are disabled when there is nowhere to go.
function Pagination({ page, total, pageSize, onPageChange }) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  return (
    <nav className="pagination" aria-label="Pages">
      <button
        type="button"
        className="button-secondary"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>
      <span>
        Page {page} of {pageCount} · {total} book{total === 1 ? '' : 's'}
      </span>
      <button
        type="button"
        className="button-secondary"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount}
      >
        Next
      </button>
    </nav>
  );
}

export default Pagination;
