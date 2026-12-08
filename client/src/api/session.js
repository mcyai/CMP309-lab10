// The browser-side storage of the login session. Only the token and the user object are
// kept, nothing else (and never the password).
//
// localStorage survives a page reload, which is what keeps the user logged in. The price: any
// script that runs on the page can read it, so a cross-site scripting (XSS) hole would expose
// the token. That is why the client never inserts user-provided text as HTML.

const STORAGE_KEY = 'readinglist.session';

// Returns { token, user }, or null when nothing (or something unusable) is stored.
export function loadSession() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (typeof stored?.token === 'string' && stored.user && typeof stored.user === 'object') {
      return { token: stored.token, user: stored.user };
    }
  } catch {
    // Missing, damaged or blocked storage all mean "no session".
  }
  return null;
}

export function saveSession({ token, user }) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}
