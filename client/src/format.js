export const rs = (n) => 'Rs ' + Math.round(n).toLocaleString('en-PK');
export const daysSince = (iso) => Math.floor((Date.now() - new Date(iso)) / 864e5);
export const when = (iso) => {
  const n = daysSince(iso);
  return n <= 0 ? 'today' : n === 1 ? 'yesterday' : `${n} days ago`;
};
export const splitList = (s) => s.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
