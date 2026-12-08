import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';

// One page, two modes: log in and create an account.
function LoginPage() {
  const { user, login, register, notice } = useAuth();
  const location = useLocation();

  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const isRegister = mode === 'register';

  // Back to the page the visitor asked for (set by ProtectedRoute), or the books page.
  const from = location.state?.from;
  const destination = from ? `${from.pathname}${from.search ?? ''}` : '/';

  // Once the session exists (after logging in, or when an already logged-in user opens
  // /login) there is nothing to do here.
  if (user) return <Navigate to={destination} replace />;

  function switchMode() {
    setMode(isRegister ? 'login' : 'register');
    setPassword('');
    setError(null);
  }

  async function handleSubmit(event) {
    event.preventDefault(); // the password must never end up in the URL
    setSubmitting(true);
    setError(null);
    try {
      await (isRegister ? register(email, password) : login(email, password));
      // The session now exists: the redirect above takes over.
    } catch (err) {
      setError(err); // the server's own message, e.g. "Invalid e-mail or password"
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="app auth-page">
      <h1>Reading List</h1>

      <form className="panel" onSubmit={handleSubmit} noValidate>
        <h2>{isRegister ? 'Create an account' : 'Log in'}</h2>

        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}

        <div className="auth-fields">
          <label className="field">
            <span>E-mail</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={isRegister ? 'new-password' : 'current-password'}
              required
            />
            {isRegister && <small>At least 8 characters, at most 72 bytes.</small>}
          </label>
        </div>

        <ErrorMessage error={error} />

        <div className="form-actions">
          <button type="submit" className="button-primary" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
          <button type="button" className="button-secondary" onClick={switchMode} disabled={submitting}>
            {isRegister ? 'I already have an account' : 'Create an account'}
          </button>
        </div>
      </form>
    </main>
  );
}

export default LoginPage;
