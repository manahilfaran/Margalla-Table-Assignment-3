import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, hasToken, setToken, setUnauthorizedHandler } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(hasToken()); // true while we check a saved token
  const [notice, setNotice] = useState('');

  // If the server ever answers 401, drop the session and send the user back to login
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken('');
      setUser(null);
      setNotice('Your session ended. Please log in again.');
    });
  }, []);

  // On first load, check whether a saved token is still valid
  useEffect(() => {
    if (!hasToken()) return;
    api.me()
      .then((res) => setUser(res.user))
      .catch(() => setToken(''))
      .finally(() => setLoading(false));
  }, []);

  const start = useCallback((res) => {
    setToken(res.token);
    setUser(res.user);
    setNotice('');
  }, []);

  const login = useCallback(async (username, password) => start(await api.login(username, password)), [start]);
  const register = useCallback(async (username, password) => start(await api.register(username, password)), [start]);
  const logout = useCallback(() => {
    setToken('');
    setUser(null);
    setNotice('');
  }, []);

  const value = useMemo(
    () => ({ user, loading, notice, login, register, logout }),
    [user, loading, notice, login, register, logout]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
