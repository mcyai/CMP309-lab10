import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import * as authApi from './api/auth.js';
import { setUnauthorizedHandler } from './api/request.js';
import { clearSession, loadSession, saveSession } from './api/session.js';

const AuthContext = createContext(null);

const EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

// Holds the login session for the whole app: { user, token, login, register, logout }.
// The session lives in localStorage (see api/session.js), so a page reload keeps it.
export function AuthProvider({ children }) {
  // Read synchronously, so the very first render of a reloaded page already knows the user.
  const [session, setSession] = useState(loadSession);
  // A short message for the login page, e.g. after the session expired.
  const [notice, setNotice] = useState('');

  const logout = useCallback((message = '') => {
    clearSession();
    setSession(null);
    setNotice(typeof message === 'string' ? message : '');
  }, []);

  // The request helper calls this when the API answers 401 to a request that sent a token.
  // A layout effect runs before every ordinary effect, so the handler is registered before
  // any child component sends its first request.
  useLayoutEffect(() => {
    setUnauthorizedHandler(() => logout(EXPIRED_MESSAGE));
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  // After a reload, ask the server who the stored token belongs to: it refreshes the user
  // (the role may have changed) and, if the token is no longer good, the 401 logs the user out.
  useEffect(() => {
    if (!loadSession()) return undefined;
    const controller = new AbortController();

    authApi
      .getMe(controller.signal)
      .then((user) => {
        const stored = loadSession();
        if (!stored) return; // logged out while the request was running
        saveSession({ token: stored.token, user });
        setSession({ token: stored.token, user });
      })
      .catch(() => {
        // 401 is handled by the unauthorized handler; other errors (server down) keep the session.
      });

    return () => controller.abort();
  }, []);

  const login = useCallback(async (email, password) => {
    const { token, user } = await authApi.login(email, password);
    saveSession({ token, user }); // stored first: the request helper reads the token from storage
    setSession({ token, user });
    setNotice('');
  }, []);

  // Creates the account, then logs in with the same credentials.
  const register = useCallback(
    async (email, password) => {
      await authApi.register(email, password);
      await login(email, password);
    },
    [login],
  );

  const clearNotice = useCallback(() => setNotice(''), []);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      login,
      register,
      logout,
      notice,
      clearNotice,
    }),
    [session, login, register, logout, notice, clearNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
