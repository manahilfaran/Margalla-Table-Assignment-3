import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// Not logged in to login page. Logged in with the wrong role to a clear "not allowed" message.
export default function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  if (loading) return <main className="shell"><p className="empty" role="status">Checking your login…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return (
      <main className="shell">
        <section className="panel">
          <h2>Managers only</h2>
          <p>Your account ({user.role}) does not have access to this page.</p>
          <p className="row"><Link to="/">Back to the menu</Link></p>
        </section>
      </main>
    );
  }
  return children;
}
