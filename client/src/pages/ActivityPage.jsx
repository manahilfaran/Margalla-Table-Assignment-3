import { useEffect, useState } from 'react';
import { api } from '../api.js';

const LABELS = { created: 'Added', updated: 'Edited', reviewed: 'Marked reviewed', deleted: 'Deleted' };

// Managers only: who changed which dish and when (GET /api/activity)
export default function ActivityPage() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    api.activity({ limit: 100 })
      .then((res) => { if (!cancelled) setEntries(res.activity); })
      .catch((err) => { if (!cancelled) setError(err.message); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <main className="shell">
      <section className="panel" aria-labelledby="act-h">
        <h2 id="act-h">Activity log</h2>
        <p className="meta">The last 100 changes to the menu, newest first.</p>

        {loading && <p className="empty" role="status">Loading activity…</p>}
        {error && <p className="err" role="alert">Could not load the activity log: {error}</p>}
        {!loading && !error && entries.length === 0 && <p className="empty">No activity yet.</p>}

        {entries.length > 0 && (
          <div className="tablewrap">
            <table>
              <caption className="sr">Menu changes</caption>
              <thead><tr><th scope="col">When</th><th scope="col">Who</th><th scope="col">Action</th><th scope="col">Dish</th><th scope="col">Details</th></tr></thead>
              <tbody>
                {entries.map((e) => (
                  <tr key={e.id}>
                    <td data-label="When">{new Date(e.at).toLocaleString()}</td>
                    <td data-label="Who">{e.username}</td>
                    <td data-label="Action">{LABELS[e.action] || e.action}</td>
                    <th scope="row" data-label="Dish">{e.dishName}</th>
                    <td data-label="Details">{e.summary || <span className="meta">–</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
