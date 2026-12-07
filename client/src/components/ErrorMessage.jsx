// Shows the server's message and, for a 400 validation response, the details
// (one message per failing field). Text is always rendered as text, never as HTML.
function ErrorMessage({ error, className = 'form-error' }) {
  if (!error) return null;

  return (
    <div className={className} role="alert">
      <p>{error.message}</p>
      {error.details?.length > 0 && (
        <ul className="error-details">
          {error.details.map((detail) => (
            <li key={detail}>{detail}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default ErrorMessage;
