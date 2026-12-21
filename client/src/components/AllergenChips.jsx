import { ALLERGENS } from '../constants.js';

// A row of tick-able allergen chips. `selected` is an array, `onToggle(allergen)` flips one.
export default function AllergenChips({ name, selected, onToggle }) {
  return (
    <div className="chips">
      {ALLERGENS.map((a) => (
        <label className="chip" key={a}>
          <input type="checkbox" name={name} value={a} checked={selected.includes(a)} onChange={() => onToggle(a)} /> {a}
        </label>
      ))}
    </div>
  );
}
