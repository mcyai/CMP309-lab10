import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';

// Wraps the pages that need a login. A visitor without a session is sent to the login page,
// and the page they asked for is passed along in the navigation state, so the login page can
// bring them back to it after a successful login.
// The server enforces the real rule (401); this only saves the visitor a pointless request.
function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}

export default ProtectedRoute;
