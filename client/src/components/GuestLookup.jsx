import { useState } from 'react';
import AllergenChips from './AllergenChips.jsx';
import { splitList } from '../format.js';

// Sorts every dish into: can offer / ask the chef first (traces) / do not offer
export default function GuestLookup({ dishes }) {
  const [avoid, setAvoid] = useState([]);
  const [other, setOther] = useState('');

  const toggle = (a) => setAvoid((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));
  const extra = splitList(other);
  const nothingPicked = avoid.length === 0 && extra.length === 0;

  const hit = (d) => d.allergens.some((a) => avoid.includes(a)) || extra.some((o) => d.ingredients.some((i) => i.includes(o)));
  const no = dishes.filter(hit);
  const ask = dishes.filter((d) => !hit(d) && d.traces.some((a) => avoid.includes(a)));
  const ok = dishes.filter((d) => !hit(d) && !ask.includes(d));

  const group = (title, cls, list, note) => (
    <div className={`res ${cls}`}>
      <h3>{title} ({list.length})</h3>
      {list.length ? (
        <ul>
          {list.map((d) => (
            <li key={d.id}>{d.name}{note && <> <span className="meta">{note(d)}</span></>}</li>
          ))}
        </ul>
      ) : <p className="meta">None.</p>}
    </div>
  );

  return (
    <section id="lookup" className="panel" aria-labelledby="lk-h">
      <h2 id="lk-h">Guest allergy lookup</h2>
      <p className="meta">A guest tells you what they avoid. Tick it to see which dishes you can offer.</p>
      <fieldset>
        <legend>Guest avoids</legend>
        <AllergenChips name="la" selected={avoid} onToggle={toggle} />
      </fieldset>
      <label htmlFor="lkOther">Other ingredients to avoid</label>
      <input id="lkOther" placeholder="e.g. coriander, mushroom" value={other} onChange={(e) => setOther(e.target.value)} />
      <div id="lkOut" aria-live="polite">
        {nothingPicked ? (
          <p className="empty">Tick what the guest avoids to see which dishes to offer.</p>
        ) : (
          <>
            {group('Can offer', 'ok', ok)}
            {group('Ask the chef first (traces)', 'ask', ask, (d) => 'traces: ' + d.traces.filter((a) => avoid.includes(a)).join(', '))}
            {group('Do not offer', 'no', no)}
          </>
        )}
      </div>
    </section>
  );
}
