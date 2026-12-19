const express = require('express');
const mongoose = require('mongoose');
const Dish = require('../models/Dish');
const HttpError = require('../utils/HttpError');
const { validateDish, ALLERGENS, CATEGORIES } = require('../utils/validateDish');
const { logAction, describeChanges } = require('../utils/audit');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
const REVIEW_AFTER_DAYS = 30;

router.use(requireAuth); // every dish route needs a logged-in user

// Reject bad ids with 400 before touching the database
router.param('id', (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) return next(new HttpError(400, 'Invalid dish id.'));
  next();
});

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reviewCutoff = () => new Date(Date.now() - REVIEW_AFTER_DAYS * 86400000);

// Add canDelete so the client knows whether to show the Delete button
function present(dish, user) {
  const json = dish.toJSON();
  const ownerId = (dish.owner._id || dish.owner).toString();
  json.canDelete = user.role === 'manager' || ownerId === user.id;
  json.needsReview = dish.lastReviewedAt < reviewCutoff();
  return json;
}

const populateOwner = (query) => query.populate('owner', 'username');

// GET /api/dishes?q=&cat=&allergen=&avoid=&needsReview=true&sort=
router.get('/', async (req, res, next) => {
  try {
    const filter = {};
    const { q, cat, allergen, avoid, needsReview, sort } = req.query;

    if (q) {
      const rx = new RegExp(escapeRegex(String(q).trim()), 'i');
      filter.$or = [{ name: rx }, { ingredients: rx }];
    }
    if (cat) {
      if (!CATEGORIES.includes(cat)) throw new HttpError(400, 'Unknown category.');
      filter.cat = cat;
    }
    if (allergen) {
      if (!ALLERGENS.includes(allergen)) throw new HttpError(400, 'Unknown allergen.');
      filter.allergens = allergen; // dishes that contain it
    }
    if (avoid) {
      const list = String(avoid).split(',').filter(Boolean);
      if (!list.every((a) => ALLERGENS.includes(a))) throw new HttpError(400, 'Unknown allergen.');
      filter.allergens = { $nin: list }; // dishes that contain none of these
    }
    if (needsReview === 'true') filter.lastReviewedAt = { $lt: reviewCutoff() };

    const sortBy = {
      name: { name: 1 },
      price: { price: 1 },
      price_desc: { price: -1 },
      updated: { updatedAt: -1 },
      oldest: { lastReviewedAt: 1 },
    }[sort] || { name: 1 };
    const dishes = await populateOwner(Dish.find(filter).collation({ locale: 'en' }).sort(sortBy));
    res.json({ dishes: dishes.map((d) => present(d, req.user)) });
  } catch (err) {
    next(err);
  }
});

// GET /api/dishes/summary  (declared before /:id so "summary" is not treated as an id)
router.get('/summary', async (req, res, next) => {
  try {
    const [total, needsReview, byCat, withNotes, allergenFree] = await Promise.all([
      Dish.countDocuments(),
      Dish.countDocuments({ lastReviewedAt: { $lt: reviewCutoff() } }),
      Dish.aggregate([{ $group: { _id: '$cat', count: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Dish.countDocuments({ note: { $ne: '' } }),
      Dish.countDocuments({ allergens: { $size: 0 } }),
    ]);
    res.json({
      total,
      needsReview,
      withNotes,
      allergenFree,
      byCategory: byCat.map((c) => ({ category: c._id, count: c.count })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/dishes/:id
router.get('/:id', async (req, res, next) => {
  try {
    const dish = await populateOwner(Dish.findById(req.params.id));
    if (!dish) throw new HttpError(404, 'Dish not found.');
    res.json({ dish: present(dish, req.user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/dishes  (managers and chefs)
router.post('/', async (req, res, next) => {
  try {
    const data = validateDish(req.body);
    const dish = await Dish.create({ ...data, owner: req.user.id });
    await logAction(req.user, dish, 'created', `${dish.name} (${dish.cat}, ${dish.price})`);
    await dish.populate('owner', 'username');
    res.status(201).json({ dish: present(dish, req.user) });
  } catch (err) {
    next(err);
  }
});

// PUT /api/dishes/:id  (managers and chefs; also refreshes the review date)
router.put('/:id', async (req, res, next) => {
  try {
    const dish = await Dish.findById(req.params.id);
    if (!dish) throw new HttpError(404, 'Dish not found.');

    const data = validateDish(req.body);
    const before = dish.toObject();
    dish.set({ ...data, lastReviewedAt: new Date() });
    await dish.save();
    await logAction(req.user, dish, 'updated', describeChanges(before, dish.toObject()));
    await dish.populate('owner', 'username');
    res.json({ dish: present(dish, req.user) });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/dishes/:id/review  ("Mark reviewed" button)
router.patch('/:id/review', async (req, res, next) => {
  try {
    const dish = await Dish.findById(req.params.id);
    if (!dish) throw new HttpError(404, 'Dish not found.');
    dish.lastReviewedAt = new Date();
    await dish.save();
    await logAction(req.user, dish, 'reviewed');
    await dish.populate('owner', 'username');
    res.json({ dish: present(dish, req.user) });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/dishes/:id  (managers can delete any dish; chefs only their own)
router.delete('/:id', async (req, res, next) => {
  try {
    const dish = await Dish.findById(req.params.id);
    if (!dish) throw new HttpError(404, 'Dish not found.');

    const isOwner = dish.owner.toString() === req.user.id;
    if (req.user.role !== 'manager' && !isOwner) {
      throw new HttpError(403, 'Only a manager or the dish creator can delete this dish.');
    }

    await dish.deleteOne();
    await logAction(req.user, dish, 'deleted');
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
