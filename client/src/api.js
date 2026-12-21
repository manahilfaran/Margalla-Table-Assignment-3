// All talking to the Express API happens here. Components never call fetch directly.
const BASE = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'mt_token';

let token = localStorage.getItem(TOKEN_KEY) || '';
let onUnauthorized = () => {};

export const hasToken = () => Boolean(token);
export function setToken(value) {
  token = value || '';
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}
// AuthContext registers a function here that logs the user out when the server says 401
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn; };

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check that the API is running.');
  }

  const text = await res.text();
  let data = {};
  try {
    data = JSON.parse(text);
  } catch {
    if (res.ok) throw new ApiError(res.status, 'The server sent an unexpected reply.');
  }

  // A 401 on any protected call means the session ended. (A wrong password on login is also 401, but there is no token yet.)
  if (res.status === 401 && token) onUnauthorized();
  if (!res.ok) throw new ApiError(res.status, data.error || `Request failed (${res.status})`);
  return data;
}

const query = (params = {}) => {
  const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  const s = qs.toString();
  return s ? `?${s}` : '';
};

export const api = {
  login: (username, password) => request('POST', '/auth/login', { username, password }),
  register: (username, password) => request('POST', '/auth/register', { username, password }),
  me: () => request('GET', '/auth/me'),

  dishes: (params) => request('GET', `/dishes${query(params)}`),
  summary: () => request('GET', '/dishes/summary'),
  createDish: (dish) => request('POST', '/dishes', dish),
  updateDish: (id, dish) => request('PUT', `/dishes/${id}`, dish),
  reviewDish: (id) => request('PATCH', `/dishes/${id}/review`),
  deleteDish: (id) => request('DELETE', `/dishes/${id}`),

  activity: (params) => request('GET', `/activity${query(params)}`),
};
