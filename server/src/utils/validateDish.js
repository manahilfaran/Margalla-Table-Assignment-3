const HttpError = require('./HttpError');

const ALLERGENS = ['nuts', 'dairy', 'gluten', 'egg', 'shellfish', 'sesame', 'fish'];
const CATEGORIES = ['Mains', 'Rice', 'Breads', 'Desserts', 'Wraps'];

function cleanAllergenList(list, label) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) throw new HttpError(422, `${label} must be a list.`);
  const out = new Set();
  for (const a of list) {
    if (typeof a !== 'string' || !ALLERGENS.includes(a)) {
      throw new HttpError(422, `${label} has an unknown allergen.`);
    }
    out.add(a);
  }
  return [...out];
}

// Server-side validation: the same rules as Assignment 2 (PHP clean_dish).
// Returns a clean object, or throws HttpError(422).
function validateDish(input) {
  const body = input && typeof input === 'object' ? input : {};

  const name = String(body.name ?? '').trim();
  if (name.length < 2 || name.length > 60) {
    throw new HttpError(422, 'Dish name must be 2 to 60 characters.');
  }

  const price = Number(body.price);
  if (body.price === null || body.price === '' || body.price === undefined ||
      !Number.isInteger(price) || price < 1 || price > 10000) {
    throw new HttpError(422, 'Price must be a whole number from 1 to 10000.');
  }

  const cat = String(body.cat ?? '');
  if (!CATEGORIES.includes(cat)) {
    throw new HttpError(422, 'Choose a valid category.');
  }

  const allergens = cleanAllergenList(body.allergens, 'Contains');
  let traces = cleanAllergenList(body.traces, 'Traces');
  traces = traces.filter((t) => !allergens.includes(t)); // a trace of something it already contains is redundant

  if (body.ingredients !== undefined && !Array.isArray(body.ingredients)) {
    throw new HttpError(422, 'Ingredients must be a list.');
  }
  const ingredients = (body.ingredients || [])
    .map((x) => String(x).trim().toLowerCase())
    .filter((x) => x !== '');
  if (ingredients.length === 0) {
    throw new HttpError(422, 'Add at least one ingredient.');
  }

  const note = String(body.note ?? '').trim();
  if (note.length > 150) {
    throw new HttpError(422, 'Cross-contact note must be 150 characters or fewer.');
  }

  return { name, price, cat, allergens, traces, ingredients, note };
}

module.exports = { validateDish, ALLERGENS, CATEGORIES };
