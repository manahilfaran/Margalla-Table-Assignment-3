import { rs, when } from '../format.js';

const Tags = ({ list }) =>
  list.length ? list.map((x) => <span className="tag" key={x}>{x}</span>) : <span className="meta">none</span>;

// The menu table. On phones each row turns into a card (see style.css), labels come from data-label.
export default function DishTable({ dishes, onEdit, onReview, onDelete, busyId }) {
  return (
    <div className="tablewrap">
      <table>
        <caption className="sr">Menu items with allergen information</caption>
        <thead>
          <tr>
            <th scope="col">Dish</th><th scope="col">Price</th><th scope="col">Contains</th>
            <th scope="col">May contain traces</th><th scope="col">Last reviewed</th><th scope="col">Actions</th>
          </tr>
        </thead>
        <tbody>
          {dishes.map((d) => (
            <tr key={d.id} className={d.needsReview ? 'stale' : ''}>
              <th scope="row" data-label="Dish">
                {d.name}<br />
                <span className="meta">{d.cat} · {d.ingredients.join(', ')}</span>
                <br /><span className="meta">Added by {d.owner?.username || 'unknown'}</span>
                {d.note && <><br /><span className="cross">{d.note}</span></>}
              </th>
              <td data-label="Price">{rs(d.price)}</td>
              <td data-label="Contains"><Tags list={d.allergens} /></td>
              <td data-label="Traces"><Tags list={d.traces} /></td>
              <td data-label="Reviewed">
                {when(d.lastReviewedAt)}<br />
                {d.needsReview ? <span className="flag">Needs review</span> : <span className="meta">Up to date</span>}
              </td>
              <td data-label="Actions" className="actions">
                <button type="button" className="ghost" disabled={busyId === d.id} onClick={() => onEdit(d)} aria-label={`Edit ${d.name}`}>Edit</button>
                <button type="button" className="ghost" disabled={busyId === d.id} onClick={() => onReview(d)} aria-label={`Mark ${d.name} as reviewed`}>Mark reviewed</button>
                {d.canDelete && (
                  <button type="button" className="ghost" disabled={busyId === d.id} onClick={() => onDelete(d)} aria-label={`Delete ${d.name}`}>Delete</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
