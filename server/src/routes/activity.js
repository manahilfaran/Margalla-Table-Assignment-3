const express = require('express');
const mongoose = require('mongoose');
const AuditLog = require('../models/AuditLog');
const HttpError = require('../utils/HttpError');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/activity?dish=<id>&limit=50   (managers only)
router.get('/', requireAuth, requireRole('manager'), async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.dish) {
      if (!mongoose.isValidObjectId(req.query.dish)) throw new HttpError(400, 'Invalid dish id.');
      filter.dish = req.query.dish;
    }
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const entries = await AuditLog.find(filter).sort({ at: -1 }).limit(limit);
    res.json({ activity: entries });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
