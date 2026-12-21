import { useEffect, useRef, useState } from 'react';
import AllergenChips from './AllergenChips.jsx';
import { api } from '../api.js';
import { CATEGORIES } from '../constants.js';
import { splitList } from '../format.js';

// Ading/ editing dish dialog. dish is null when adding.
export default function DishForm({ dish, onClose, onSaved }) {
  const dialogRef = useRef(null);
  const [name, setName] = useState(dish?.name ?? '');
  const [price, setPrice] = useState(dish?.price ?? '');
  const [cat, setCat] = useState(dish?.cat ?? CATEGORIES[0]);
  const [allergens, setAllergens] = useState(dish?.allergens ?? []);
  const [traces, setTraces] = useState(dish?.traces ?? []);
  const [ingredients, setIngredients] = useState(dish ? dish.ingredients.join(', ') : '');
  const [note, setNote] = useState(dish?.note ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Open as a modal once
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg.open) dlg.showModal();
  }, []);

  const flip = (setter) => (a) =>
    setter((cur) => (cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a]));

  async function submit(e) {
    e.preventDefault();
    setError('');
    const list = splitList(ingredients);
    // Quick checks for a fast message; the server repeats every rule and has the final say
    if (name.trim().length < 2) return setError('Dish name must be at least 2 characters.');
    if (!Number.isInteger(Number(price)) || Number(price) < 1 || Number(price) > 10000)
      return setError('Price must be a whole number from 1 to 10000.');
    if (!list.length) return setError('Add at least one ingredient.');

    const body = {
      name: name.trim(),
      price: Number(price),
      cat,
      allergens,
      traces: traces.filter((a) => !allergens.includes(a)),
      ingredients: list,
      note: note.trim(),
    };
    setSaving(true);
    try {
      const res = dish ? await api.updateDish(dish.id, body) : await api.createDish(body);
      onSaved(res.dish, Boolean(dish));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="eTitle"
      onCancel={(e) => { e.preventDefault(); onClose(); }} // Esc key
    >
      <form onSubmit={submit} noValidate>
        <h2 id="eTitle">{dish ? `Edit ${dish.name}` : 'Add dish'}</h2>
        <label htmlFor="eName">Dish name</label>
        <input id="eName" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoFocus />
        <label htmlFor="ePrice">Price (Rs)</label>
        <input id="ePrice" type="number" min="1" max="10000" value={price} onChange={(e) => setPrice(e.target.value)} />
        <label htmlFor="eCat">Category</label>
        <select id="eCat" value={cat} onChange={(e) => setCat(e.target.value)}>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <fieldset>
          <legend>Contains</legend>
          <AllergenChips name="ea" selected={allergens} onToggle={flip(setAllergens)} />
        </fieldset>
        <fieldset>
          <legend>May contain traces of</legend>
          <AllergenChips name="et" selected={traces} onToggle={flip(setTraces)} />
        </fieldset>
        <label htmlFor="eIng">Ingredients (comma separated)</label>
        <input id="eIng" value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
        <label htmlFor="eNote">Cross-contact note (optional)</label>
        <textarea id="eNote" rows="2" maxLength={150} value={note} onChange={(e) => setNote(e.target.value)} />
        <p className="err" role="alert">{error}</p>
        <div className="row">
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save dish'}</button>
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </dialog>
  );
}