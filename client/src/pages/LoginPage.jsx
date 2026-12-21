import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { user, login, register, notice } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('login'); // 'login' or 'register'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Enter a username and password.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') await login(username, password);
      else await register(username, password);
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const isLogin = mode === 'login';

  return (
    <main className="login-wrap">
      <h1>Margalla Table</h1>
      <p className="meta">Menu and allergen manager</p>
      <section className="panel" aria-labelledby="lTitle">
        <h2 id="lTitle">{isLogin ? 'Staff login' : 'Create a chef account'}</h2>
        <p className="meta">{isLogin ? 'Sign in to view and manage the menu.' : 'New accounts are chefs. A manager account is set up by the restaurant.'}</p>
        {notice && <p className="err" role="alert">{notice}</p>}
        <form id="loginForm" onSubmit={submit} noValidate>
          <label htmlFor="lUser">Username</label>
          <input id="lUser" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" maxLength={30} />
          <label htmlFor="lPass">Password</label>
          <input id="lPass" type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            autoComplete={isLogin ? 'current-password' : 'new-password'} maxLength={100} />
          {!isLogin && <p className="meta">At least 8 characters. Username: letters, numbers and underscores.</p>}
          <p className="err" role="alert">{error}</p>
          <div className="row">
            <button type="submit" disabled={busy}>{busy ? 'Please wait…' : isLogin ? 'Log in' : 'Create account'}</button>
            <button type="button" className="ghost" onClick={() => { setMode(isLogin ? 'register' : 'login'); setError(''); }}>
              {isLogin ? 'Create an account' : 'Back to login'}
            </button>
          </div>
        </form>
        {isLogin && (
          <p className="meta">
            Demo accounts:<br />
            manager / Manager#2026<br />
            chef / Chef#2026
          </p>
        )}
      </section>
    </main>
  );
}
