import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { ALLERGENS, CATEGORIES } from '../constants.js';
import StatsCards from '../components/StatsCards.jsx';
import GuestLookup from '../components/GuestLookup.jsx';
import DishTable from '../components/DishTable.jsx';
import DishForm from '../components/DishForm.jsx';

const SORTS = { name: 'name', low: 'price', high: 'price_desc', old: 'oldest' }; // dropdown value -> API sort
const EMPTY_FILTERS = { q: '', cat: '', has: '', free: '', state: '', sort: 'name' };

export default function MenuPage() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedQ, setDebouncedQ] = useState('');
  const [version, setVersion] = useState(0); // bump to reload everything after a change

  const [summary, setSummary] = useState(null);
  const [all, setAll] = useState([]);        // every dish: used by the guest lookup, CSV and recent changes
  const [rows, setRows] = useState([]);      // dishes matching the filters
  const [loadingRows, setLoadingRows] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [editing, setEditing] = useState(null); // null | 'new' | dish
  const [busyId, setBusyId] = useState(null);
  const [message, setMessage] = useState({ text: '', bad: false });

  const setFilter = (key) => (e) => setFilters((f) => ({ ...f, [key]: e.target.value }));
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  // Wait until the person stops typing before searching
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(filters.q.trim()), 300);
    return () => clearTimeout(t);
  }, [filters.q]);

  // Overview numbers and the full list (reloaded after every change)
  useEffect(() => {
    let cancelled = false;
    Promise.all([api.summary(), api.dishes()])
      .then(([s, a]) => { if (!cancelled) { setSummary(s); setAll(a.dishes); } })
      .catch((err) => { if (!cancelled) setLoadError(err.message); });
    return () => { cancelled = true; };
  }, [version]);

  // The table: the server does the searching, filtering and sorting
  useEffect(() => {
    let cancelled = false;
    setLoadingRows(true);
    api.dishes({
      q: debouncedQ, cat: filters.cat, allergen: filters.has, avoid: filters.free,
      needsReview: filters.state === 'old' ? 'true' : '', sort: SORTS[filters.sort],
    })
      .then((res) => { if (!cancelled) { setRows(res.dishes); setLoadError(''); } })
      .catch((err) => { if (!cancelled) setLoadError(err.message); })
      .finally(() => { if (!cancelled) setLoadingRows(false); });
    return () => { cancelled = true; };
  }, [debouncedQ, filters.cat, filters.has, filters.free, filters.state, filters.sort, version]);

  const shown = filters.state === 'note' ? rows.filter((d) => d.note) : rows;
  const recent = useMemo(
    () => [...all].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5),
    [all]
  );

  const say = (text, bad = false) => setMessage({ text, bad });

  async function markReviewed(d) {
    setBusyId(d.id);
    try {
      await api.reviewDish(d.id);
      say(`${d.name} marked as reviewed.`);
      reload();
    } catch (err) {
      say(`Could not mark as reviewed: ${err.message}`, true);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(d) {
    if (!window.confirm(`Delete ${d.name} from the menu?`)) return;
    setBusyId(d.id);
    try {
      await api.deleteDish(d.id);
      say(`${d.name} deleted.`);
      reload();
    } catch (err) {
      say(`Could not delete: ${err.message}`, true);
    } finally {
      setBusyId(null);
    }
  }

  function saved(dish, wasEdit) {
    setEditing(null);
    say(`${dish.name} ${wasEdit ? 'saved' : 'added'}.`);
    reload();
  }

  function exportCsv() {
    if (!all.length) return say('Nothing to export. The menu is empty.', true);
    const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
    const lines = [
      ['Name', 'Category', 'Price', 'Contains', 'Traces', 'Ingredients', 'Note', 'Last reviewed'],
      ...all.map((d) => [d.name, d.cat, d.price, d.allergens.join('; '), d.traces.join('; '), d.ingredients.join('; '), d.note, d.lastReviewedAt]),
    ].map((r) => r.map(q).join(','));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = 'menu.csv';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  // One line that always tells the person what is going on: loading, error, empty or a count
  let status;
  if (loadingRows) status = 'Loading menu…';
  else if (loadError) status = `Could not load the menu: ${loadError}`;
  else if (shown.length) status = `Showing ${shown.length} of ${summary?.total ?? all.length} dishes.`;
  else if ((summary?.total ?? all.length) > 0) status = 'No dishes match these filters. Clear a filter or the search box.';
  else status = 'The menu is empty. Click Add dish to start.';

  return (
    <main className="shell">
      <StatsCards summary={summary} loading={!summary && !loadError} />
      <GuestLookup dishes={all} />

      <section id="menu" aria-labelledby="menu-h">
        <div className="head">
          <h2 id="menu-h">Menu management</h2>
          <div className="row">
            <button type="button" onClick={() => setEditing('new')}>Add dish</button>
            <button type="button" className="ghost" onClick={exportCsv}>Export CSV</button>
          </div>
        </div>

        <form className="toolbar" onSubmit={(e) => e.preventDefault()} noValidate>
          <div><label htmlFor="search">Search dish or ingredient</label>
            <input id="search" type="search" value={filters.q} onChange={setFilter('q')} /></div>
          <div><label htmlFor="cat">Category</label>
            <select id="cat" value={filters.cat} onChange={setFilter('cat')}>
              <option value="">All</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select></div>
          <div><label htmlFor="has">Contains</label>
            <select id="has" value={filters.has} onChange={setFilter('has')}>
              <option value="">Any allergen</option>{ALLERGENS.map((a) => <option key={a}>{a}</option>)}
            </select></div>
          <div><label htmlFor="free">Free from</label>
            <select id="free" value={filters.free} onChange={setFilter('free')}>
              <option value="">No filter</option>{ALLERGENS.map((a) => <option key={a}>{a}</option>)}
            </select></div>
          <div><label htmlFor="state">Show</label>
            <select id="state" value={filters.state} onChange={setFilter('state')}>
              <option value="">All dishes</option>
              <option value="old">Needs review</option>
              <option value="note">Has cross-contact note</option>
            </select></div>
          <div><label htmlFor="sort">Sort by</label>
            <select id="sort" value={filters.sort} onChange={setFilter('sort')}>
              <option value="name">Name</option>
              <option value="low">Price: low to high</option>
              <option value="high">Price: high to low</option>
              <option value="old">Oldest review first</option>
            </select></div>
        </form>

        <p id="status" role="status" aria-live="polite" className={loadError ? 'bad' : ''}>{status}</p>
        {message.text && <p className={message.bad ? 'err' : 'ok-msg'} role="status">{message.text}</p>}

        {shown.length > 0 && (
          <DishTable dishes={shown} busyId={busyId} onEdit={setEditing} onReview={markReviewed} onDelete={remove} />
        )}
      </section>

      <section id="recent" className="panel" aria-labelledby="rc-h">
        <h2 id="rc-h">Recent changes</h2>
        {recent.length ? (
          <ol id="recentList">
            {recent.map((d) => (
              <li key={d.id}><strong>{d.name}</strong> <span className="meta">{new Date(d.updatedAt).toLocaleString()}</span></li>
            ))}
          </ol>
        ) : <p className="empty">No changes yet.</p>}
      </section>

      {editing && (
        <DishForm dish={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={saved} />
      )}
    </main>
  );
}
